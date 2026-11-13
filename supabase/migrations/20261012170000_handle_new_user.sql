-- Runs when Supabase Auth creates a login. Signup metadata decides the role:
-- practitioner only when the account was created from /signup?role=practitioner.
-- Existing accounts are not changed on sign-in.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  stored_role text;
  account_name text;
  role_type_oid oid;
begin
  requested_role := lower(btrim(coalesce(new.raw_user_meta_data ->> 'role', 'client')));
  if requested_role is distinct from 'practitioner' then
    requested_role := 'client';
  end if;

  account_name := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if account_name is null then
    account_name := split_part(coalesce(new.email, 'member'), '@', 1);
  end if;

  select a.atttypid
    into role_type_oid
  from pg_attribute a
  join pg_class c on c.oid = a.attrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname = 'users'
    and a.attname = 'role'
    and a.attnum > 0
    and not a.attisdropped;

  if role_type_oid is null then
    raise exception 'public.users.role column was not found';
  end if;

  select e.enumlabel
    into stored_role
  from pg_enum e
  where e.enumtypid = role_type_oid
    and lower(e.enumlabel) = requested_role
  limit 1;

  if stored_role is null then
    raise exception 'Role % is not a value of public.users.role', requested_role;
  end if;

  execute format(
    'insert into public.users (user_id, full_name, email, role, created_at) values ($1, $2, $3, $4::%s, now())',
    role_type_oid::regtype
  )
  using new.id, account_name, new.email, stored_role;

  if requested_role = 'practitioner' then
    insert into public.practitioner_profiles (profile_id, user_id, healing_methodology)
    values (gen_random_uuid(), new.id, 'Not specified yet');
  end if;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', requested_role)
  where id = new.id;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
