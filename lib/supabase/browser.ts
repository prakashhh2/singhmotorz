'use client';

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { supabaseKey, supabaseUrl } from './public-config';

let client: SupabaseClient | undefined;

export function createSupabaseBrowserClient() {
  if (!supabaseUrl || !supabaseKey) throw new Error('Supabase public credentials are not configured.');
  client ??= createClient(supabaseUrl, supabaseKey, { auth: { autoRefreshToken: false, persistSession: false } });
  return client;
}
