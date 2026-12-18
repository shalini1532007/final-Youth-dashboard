import { supabase } from './lib/supabase';

export interface UserSession {
  userId: string;
  centreId: string;
  role: 'staff' | 'youth_leader';
  displayName: string;
  teamLabel: string;
  provider?: 'supabase' | 'local';
}

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  let authHeader: Record<string, string> = {};
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) {
      authHeader = { Authorization: `Bearer ${token}` };
    }
  }

  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...authHeader,
      ...(options?.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}
