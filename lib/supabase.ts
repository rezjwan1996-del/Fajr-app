import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('[Supabase] Missing environment variables: EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY');
}

const normalizedSupabaseUrl = supabaseUrl?.replace(/\/rest\/v1\/?$/, '') ?? '';

console.log('[Supabase] raw EXPO_PUBLIC_SUPABASE_URL =', supabaseUrl);
console.log('[Supabase] anon key loaded =', Boolean(supabaseAnonKey));
if (supabaseUrl && normalizedSupabaseUrl !== supabaseUrl) {
  console.log('[Supabase] normalized URL to base project URL:', normalizedSupabaseUrl);
}

export const supabase = createClient(normalizedSupabaseUrl, supabaseAnonKey ?? '');

console.log('[Supabase] initialized with URL:', normalizedSupabaseUrl);
