import { headers } from 'next/headers';
import { auth, hasValidAuthConfig } from './auth';
import { createSupabaseAdminClient, supabaseAdminConfigured } from './supabase/admin';

export async function getStaffContext(request?: Request) {
  if (!supabaseAdminConfigured || !hasValidAuthConfig()) return null;
  const requestHeaders = request ? new Headers(request.headers) : new Headers(await headers());
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) return null;
  return { supabase: createSupabaseAdminClient(), user: session.user, session: session.session };
}
