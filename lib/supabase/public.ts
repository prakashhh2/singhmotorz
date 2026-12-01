import { createClient } from '@supabase/supabase-js';
import { supabaseKey, supabaseUrl } from './public-config';

export function createSupabasePublicClient() {
  if (!supabaseUrl || !supabaseKey) throw new Error('Supabase public credentials are not configured.');
  return createClient(supabaseUrl, supabaseKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
