import { supabase } from './supabase';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

export async function api(path, options = {}) {
  if (!apiBaseUrl) {
    throw new Error('The API is not configured. Set VITE_API_BASE_URL in your .env file.');
  }

  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;

  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (data.session?.access_token) {
    headers.set('Authorization', `Bearer ${data.session.access_token}`);
  }

  const response = await fetch(`${apiBaseUrl}${path}`, { ...options, headers });

  if (response.status === 401) {
    await supabase.auth.signOut();
    const expired = new Error('Your session has expired. Please sign in again.');
    expired.status = 401;
    throw expired;
  }
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const requestError = new Error(body?.error?.message || body?.title || body?.message || `Request failed (${response.status}).`);
    requestError.status = response.status;
    throw requestError;
  }
  if (response.status === 204) return undefined;
  if (body && typeof body === 'object' && body.success === true && 'data' in body) return body.data;
  return body;
}
