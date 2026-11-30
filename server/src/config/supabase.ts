import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

export const isSupabaseConfigured =
  !env.SUPABASE_URL.includes('your-project-id') &&
  !env.SUPABASE_URL.includes('placeholder') &&
  !env.SUPABASE_SERVICE_ROLE_KEY.includes('placeholder') &&
  !env.SUPABASE_SERVICE_ROLE_KEY.includes('your-supabase');

if (!isSupabaseConfigured) {
  console.warn(
    '\n⚠️  [SUPABASE NOTICE]: server/.env still has placeholder credentials ("your-project-id.supabase.co").\n' +
    '👉  Please open server/.env and paste your real SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from https://supabase.com/dashboard/project/_/settings/api\n'
  );
}

// Admin client with service_role key to bypass RLS for server-authorized operations
export const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

// Public client using anon key
export const supabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
  auth: {
    persistSession: false,
  },
});
