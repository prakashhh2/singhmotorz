import { NextResponse } from 'next/server';
import { getStaffContext } from '@/lib/api-auth';
import { getAdminSettings } from '@/lib/settings';
import { sendAppointmentNotification } from '@/lib/appointment-email';
import { isTrustedMutationOrigin } from '@/lib/security';
import { apiFailure } from '@/lib/api-errors';

export const runtime = 'nodejs';
const statuses = ['Pending', 'Confirmed', 'Rescheduled', 'Cancelled', 'Completed', 'No-show'];

export async function GET(request: Request) {
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  const url = new URL(request.url); const status = url.searchParams.get('status'); const search = url.searchParams.get('search')?.trim();
  let query = context.supabase.from('appointments').select('*, vehicle:vehicles(year, make, model, trim)').order('preferred_date', { ascending: true }).order('preferred_time', { ascending: true });
  if (status && statuses.includes(status)) query = query.eq('status', status);
  if (search) query = query.or(`customer_name.ilike.%${search}%,customer_email.ilike.%${search}%,customer_phone.ilike.%${search}%`);
  const { data, error } = await query;
  if (error) return apiFailure('Admin appointments list failed', error);
  return NextResponse.json(data || []);
}

export async function PATCH(request: Request) {
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  const body = await request.json(); const id = String(body.id || ''); const status = String(body.status || '');
  if (!id || !statuses.includes(status)) return NextResponse.json({ error: 'Appointment update is invalid.' }, { status: 400 });
  const update: Record<string, unknown> = { status, staff_notes: typeof body.staffNotes === 'string' ? body.staffNotes.trim() : '' };
  if (body.preferredDate) update.preferred_date = body.preferredDate;
  if (body.preferredTime) update.preferred_time = body.preferredTime;
  if (['Confirmed', 'Rescheduled'].includes(status)) {
    const settings = await getAdminSettings().catch(() => ({ appointmentCapacity: 1 }));
    const { data: current } = await context.supabase.from('appointments').select('preferred_date, preferred_time').eq('id', id).single();
    const date = String(update.preferred_date || current?.preferred_date || ''); const time = String(update.preferred_time || current?.preferred_time || '');
    const { count } = await context.supabase.from('appointments').select('id', { count: 'exact', head: true }).eq('preferred_date', date).eq('preferred_time', time).in('status', ['Confirmed', 'Rescheduled']).neq('id', id);
    if ((count || 0) >= settings.appointmentCapacity) return NextResponse.json({ error: 'That time is already at capacity.' }, { status: 409 });
  }
  const { data, error } = await context.supabase.from('appointments').update(update).eq('id', id).select('*, vehicle:vehicles(year, make, model, trim)').single();
  if (error) return apiFailure('Admin appointment update failed', error, 400);
  if (status === 'Confirmed' || status === 'Rescheduled' || status === 'Cancelled') {
    const settings = await getAdminSettings().catch(() => null);
    if (settings) await sendAppointmentNotification(data, settings, status === 'Confirmed' ? 'customer_confirmed' : status === 'Rescheduled' ? 'customer_rescheduled' : 'customer_cancelled');
  }
  return NextResponse.json(data);
}
