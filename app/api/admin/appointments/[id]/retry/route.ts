import { NextResponse } from 'next/server';
import { getStaffContext } from '@/lib/api-auth';
import { getAdminSettings } from '@/lib/settings';
import { sendAppointmentNotification } from '@/lib/appointment-email';
import { isTrustedMutationOrigin } from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  const { data: appointment, error } = await context.supabase.from('appointments').select('*, vehicle:vehicles(year, make, model, trim)').eq('id', id).single();
  if (error || !appointment) return NextResponse.json({ error: 'Appointment not found.' }, { status: 404 });
  const settings = await getAdminSettings();
  await Promise.all([sendAppointmentNotification(appointment, settings, 'owner_new'), sendAppointmentNotification(appointment, settings, 'customer_received')]);
  return NextResponse.json({ ok: true });
}
