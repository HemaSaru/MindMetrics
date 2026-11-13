# MindMetrics: Development Plan

A plan for building the MindMetrics project (IGNOU MCSP-232) with .NET 8, Supabase and React.

## Who does what

| Layer | Owns | Does not own |
|---|---|---|
| **Supabase** | Postgres tables, auth (signup, login, JWT issuing), seed data, Row Level Security (RLS) | Business logic |
| **.NET 8 API** | Sentiment scoring, recommendation mapping, authorization rules, analytics queries, validation | Storing passwords or issuing tokens |
| **React** | UI, forms, charts, calling the API | Any scoring or rules logic |

**Request flow:**
1. React logs in with `supabase-js` and gets a JWT.
2. React sends that JWT to the .NET API as `Authorization: Bearer ...`.
3. .NET validates the JWT and reads the user's id and role from it.
4. .NET talks to Postgres through EF Core and Npgsql.

The synopsis lists .NET as the backend, so route all data through it. Use `supabase-js` in React only for login, signup and logout.

## Supabase

- **Schema:** Create the five tables via the SQL editor, with the check constraints. Use `snake_case` column names, which is the Postgres convention and works better with EF Core.
- **Users table:** Keep a `users` table that mirrors `auth.users`, filled by a database trigger on signup. That way you don't store passwords yourself, and the `PasswordHash` column in the ER section can be dropped or explained.
- **Role storage:** Put the authoritative role in `app_metadata`, not `user_metadata`. Never copy a user-selected role from signup metadata into `app_metadata`; public signup creates Clients, while Practitioner accounts are assigned by a trusted administrator or a verified invitation flow.
- **Seed data:** Seed `WellnessTreatments` with 5 or 6 non-overlapping score ranges. Also seed 2 practitioners, 3 clients and about 20 journal entries per client, so charts aren't empty during the demo.
- **RLS:** Turn it on for every table. The .NET connection normally uses a privileged role that bypasses RLS, so also enforce "practitioner sees only assigned clients" in .NET code. In the viva, describe RLS as the second layer of defense.
- **Connection string:** Use the Supabase pooler string for .NET.

## .NET 8 API

Structure it as four projects, which matches the Clean Architecture claim:

- `MindMetrics.Domain`: entities and enums.
- `MindMetrics.Application`: interfaces, DTOs, and the sentiment and recommendation services.
- `MindMetrics.Infrastructure`: EF Core `DbContext` and repositories.
- `MindMetrics.Api`: controllers, JWT setup, global exception middleware.

**Endpoints:**

- `POST /api/journal`: validates the text, scores it, finds the matching treatment, saves the entry, and returns the score and recommendation.
- `GET /api/journal`: the client's own history.
- `GET /api/practitioner/clients`: the assigned clients.
- `GET /api/practitioner/clients/{id}/trends`: aggregated scores per day or week.
- `POST` and `GET` on notes, for FR5.
- `POST /api/assignments`: link a client to a practitioner.

**Sentiment engine:**

- Write your own small class: tokenize, lowercase, remove stop words, sum word scores from a lexicon (a dictionary of word to score), handle negation ("not happy"), then normalize to -1..+1. This is the best choice for a college project, because you can show and explain the code.
- Alternatively, use a NuGet package such as VaderSharp2, but then you can't explain its internals.
- Either way, put it behind an `ISentimentAnalyzer` interface. That shows polymorphism and lets you unit test it.

**Security:**

- Add JwtBearer authentication and validate the token against Supabase's signing key.
- Use `[Authorize(Policy = "Practitioner")]` style policies.
- Add a global exception middleware, FluentValidation or data annotations, and HTML sanitization of journal text.

**Testing:** Write xUnit tests for the sentiment engine and the recommendation range lookup. You can show them in the demo.

## React (Vite + Tailwind)

- **Libraries:** `react-router`, `@supabase/supabase-js` (auth only), TanStack Query for API calls, and Recharts for charts.
- **Pages:**
  - Login for Clients and provisioned Practitioners; public registration creates Client accounts.
  - Client: Journal (write, then see the score and recommendation) and History (line chart).
  - Practitioner: Clients list, Client detail (trend chart and entries), and a Notes panel.
- **Protected routes:** Gate pages by role, but treat that only as UX. The API enforces the real rules.
- **API wrapper:** Write one small wrapper that attaches the token to every request.

## Gaps in the synopsis to fix first

1. **FR5 has no table.** The synopsis promises practitioner notes and feedback but has no `PractitionerNotes` table. Add one (id, assignment_id or client_id, practitioner_id, note, created_at).
2. **Assignment flow.** Decide how a client gets a practitioner. The simplest version: the client picks one from a list, which creates an `Active` assignment.
3. **Treatment ranges.** Make sure they cover -1 to +1 with no gaps or overlaps. The inclusive `>= MinScore AND <= MaxScore` check would match two rows at a boundary.
4. **Crisis safety.** For very negative scores, show a "please reach out to a professional or helpline" message. It's one line of code and shows responsible design.

## Suggested order

1. **Foundations:** Supabase project, schema and seed data. Create the .NET solution, connect it to the database, and validate the JWT. Create the React app and get login working. Aim for "log in, call a protected `/me` endpoint, see the role".
2. **Core feature:** the sentiment engine with tests, the recommendation lookup, and the journal endpoint with its page.
3. **Practitioner side:** assignments, the clients list, trends, charts and notes.
4. **Hardening:** validation, error handling, RLS, loading and error states, and the deployed demo.
5. **Documentation:** screenshots, the final diagrams (update them to match the corrected schema), the test report, and the viva practice.

## Deployment

- **Frontend:** Vercel or Netlify.
- **API:** Render or Railway, using a Dockerfile.
- **Database:** Supabase.

All three have free tiers. Also keep the project running locally as a backup for the live demo.
