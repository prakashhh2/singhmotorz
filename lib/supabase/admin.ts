import { createClient } from '@supabase/supabase-js';
import { supabaseServiceRoleKey, supabaseUrl } from './config';

function usableSecret(value: string) {
  return Boolean(value && value.length >= 20 && !/^your[_-]|^YOUR[_-]|placeholder/i.test(value));
}

export const supabaseAdminConfigured = Boolean(supabaseUrl && /^https:\/\/[\w-]+\.supabase\.co$/.test(supabaseUrl) && usableSecret(supabaseServiceRoleKey));

export function createSupabaseAdminClient() {
  if (!supabaseAdminConfigured) throw new Error('Supabase server credentials are not configured.');
  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
