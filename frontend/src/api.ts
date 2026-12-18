import { supabase } from './lib/supabase';

export interface UserSession {
  userId: string;
  centreId: string;
  role: 'staff' | 'youth_leader';
  displayName: string;
  teamLabel: string;
  provider?: 'supabase' | 'local';
}

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '')
  .trim()
  .replace(/\/+$/, '');

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  let authHeader: Record<string, string> = {};
  if (supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (token) {
        authHeader = { Authorization: `Bearer ${token}` };
      }
    } catch {
      // Ignore auth session read errors
    }
  }

  const targetUrl = url.startsWith('/api/') && API_BASE ? `${API_BASE}${url}` : url;
  const res = await fetch(targetUrl, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader,
      ...(options?.headers || {}),
    },
    ...options,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      `API endpoint (${url}) returned a non-JSON response. Make sure the backend server is running and VITE_API_BASE_URL is configured for production deployments.`
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}
