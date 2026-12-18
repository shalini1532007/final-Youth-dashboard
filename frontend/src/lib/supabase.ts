import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function cleanEnv(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/^["']|["']$/g, '');
}

const supabaseUrl = cleanEnv(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = cleanEnv(import.meta.env.VITE_SUPABASE_ANON_KEY);

const hasValidUrl = /^https?:\/\/.+/i.test(supabaseUrl);

export const isSupabaseConfigured = Boolean(
  hasValidUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('REPLACE_WITH') &&
    !supabaseAnonKey.includes('REPLACE_WITH')
);

let client: SupabaseClient | null = null;
if (isSupabaseConfigured) {
  try {
    client = createClient(supabaseUrl, supabaseAnonKey);
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
    client = null;
  }
}

export const supabase: SupabaseClient | null = client;
