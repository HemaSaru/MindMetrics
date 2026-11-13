import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);
const APP_ROLES = new Set(['client', 'practitioner']);

function normalizeAppRole(value) {
  if (typeof value !== 'string') return null;
  const role = value.trim().toLowerCase();
  return APP_ROLES.has(role) ? role : null;
}

function roleFromSession(session) {
  return normalizeAppRole(session?.user?.app_metadata?.role);
}

function roleFromProfile(profile) {
  return normalizeAppRole(profile?.role);
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [sessionReady, setSessionReady] = useState(!isSupabaseConfigured);
  const [role, setRole] = useState(null);
  const [resolvedUserId, setResolvedUserId] = useState(null);
  const [roleError, setRoleError] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;

    let mounted = true;
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession);
        setSessionReady(true);
        setError('');
      }
    });

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!mounted) return;
      setSession(data.session);
      setError(sessionError?.message ?? '');
      setSessionReady(true);
    }).catch((sessionError) => {
      if (!mounted) return;
      setError(sessionError.message);
      setSessionReady(true);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!sessionReady || !session?.user) {
      setRole(null);
      setRoleError('');
      setResolvedUserId(null);
      return undefined;
    }

    const userId = session.user.id;
    if (!userId) {
      setRole(null);
      setRoleError('');
      setResolvedUserId(null);
      return undefined;
    }

    let cancelled = false;
    let sessionEnded = false;
    setRoleError('');

    api('/api/me')
      .then((profile) => {
        if (cancelled) return;
        setRole(roleFromProfile(profile) ?? roleFromSession(session));
      })
      .catch((profileError) => {
        if (cancelled) return;
        if (profileError.status === 401) {
          sessionEnded = true;
          return;
        }
        const metadataRole = roleFromSession(session);
        setRole(metadataRole);
        if (!metadataRole && profileError.status !== 404) setRoleError(profileError.message);
      })
      .finally(() => {
        if (!cancelled && !sessionEnded) setResolvedUserId(userId);
      });

    return () => {
      cancelled = true;
    };
  }, [session, sessionReady]);

  const userId = session?.user?.id ?? null;
  const loading = !sessionReady || userId !== resolvedUserId;

  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    role,
    roleError,
    loading,
    error,
    configured: isSupabaseConfigured,
    signOut: async () => {
      if (!supabase) return;
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
    },
  }), [session, role, roleError, loading, error]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
