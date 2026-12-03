import { NextResponse } from 'next/server';
import { getAdminSettings, settingsPayload } from '@/lib/settings';
import { getStaffContext } from '@/lib/api-auth';
import { revalidatePath } from 'next/cache';
import { isTrustedMutationOrigin } from '@/lib/security';
import { apiFailure } from '@/lib/api-errors';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  try { return NextResponse.json(await getAdminSettings()); }
  catch (error) { return apiFailure('Admin settings load failed', error); }
}

export async function PATCH(request: Request) {
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  try {
    const payload = settingsPayload(await request.json());
    if (!payload.name) return NextResponse.json({ error: 'Dealership name is required.' }, { status: 400 });
    const { data, error } = await context.supabase.from('dealership_settings').upsert(payload, { onConflict: 'id' }).select('*').single();
    if (error) return apiFailure('Admin settings save failed', error, 400);
    revalidatePath('/', 'page'); revalidatePath('/contact', 'page'); revalidatePath('/appointments', 'page');
    return NextResponse.json({ ok: true, settings: data });
  } catch (error) { return apiFailure('Admin settings save failed', error, 400); }
}
