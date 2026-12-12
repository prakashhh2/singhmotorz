import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { auth, hasValidAuthConfig } from './auth';
import { createSupabaseAdminClient, supabaseAdminConfigured } from './supabase/admin';

type StaffContext = { supabase: ReturnType<typeof createSupabaseAdminClient>; user: { id: string; name: string; email: string }; session: unknown };
type StaffAuthResult = { context: StaffContext | null; status: 200 | 401 | 403 | 503 };

async function resolveStaffContext(request?: Request): Promise<StaffAuthResult> {
  if (!supabaseAdminConfigured || !hasValidAuthConfig()) return { context: null, status: 503 };
  const requestHeaders = request ? new Headers(request.headers) : new Headers(await headers());
  let session;
  try { session = await auth.api.getSession({ headers: requestHeaders }); }
  catch (error) { console.error('Staff session validation failed:', error instanceof Error ? error.message : 'unknown error'); return { context: null, status: 503 }; }
  if (!session) return { context: null, status: 401 };
  try {
    const supabase = createSupabaseAdminClient();
    const { data: staff, error } = await supabase.from('user').select('id, role, banned, "banExpires"').eq('id', session.user.id).maybeSingle();
    if (error) return { context: null, status: 503 };
    const banExpires = staff?.banExpires ? new Date(staff.banExpires).getTime() : null;
    if (!staff || staff.role !== 'admin' || staff.banned || (staff.banExpires && (banExpires === null || !Number.isFinite(banExpires) || banExpires <= Date.now()))) return { context: null, status: 403 };
    return { context: { supabase, user: session.user, session: session.session }, status: 200 };
  } catch (error) {
    console.error('Staff authorization lookup failed:', error instanceof Error ? error.message : 'unknown error');
    return { context: null, status: 503 };
  }
}

export async function getStaffContext(request?: Request) {
  return (await resolveStaffContext(request)).context;
}

export async function requireStaffContext(request?: Request) {
  const result = await resolveStaffContext(request);
  if (result.context) return result.context;
  const message = result.status === 403 ? 'Staff authorization required.' : result.status === 503 ? 'Authentication service is unavailable.' : 'Staff authentication required.';
  return NextResponse.json({ error: message }, { status: result.status, headers: { 'Cache-Control': 'private, no-store' } });
}
