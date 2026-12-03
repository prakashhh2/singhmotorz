import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { getAdminSettings, getPublicSettings } from '@/lib/settings';
import { sendAppointmentNotification } from '@/lib/appointment-email';

export const runtime = 'nodejs';

const types = new Set(['Test drive', 'Vehicle inquiry', 'Dealership visit', 'General consultation']);
const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
function localNow() { const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()); return `${parts.find((p) => p.type === 'year')?.value}-${parts.find((p) => p.type === 'month')?.value}-${parts.find((p) => p.type === 'day')?.value}T${parts.find((p) => p.type === 'hour')?.value}:${parts.find((p) => p.type === 'minute')?.value}`; }
function weekday(date: string) { return new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`)); }
function minutes(value: string) { const [hour, minute] = value.split(':').map(Number); return hour * 60 + minute; }
function withinBusinessHours(date: string, time: string, hours: Awaited<ReturnType<typeof getPublicSettings>>['businessHours']) { const day = weekday(date); const current = minutes(time); return hours.some((hour) => !hour.closed && (hour.day === day || hour.day === 'Monday-Friday' && !['Saturday', 'Sunday'].includes(day)) && current >= minutes(hour.open) && current < minutes(hour.close)); }

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = text(body.name); const email = text(body.email).toLowerCase(); const phone = text(body.phone); const type = text(body.appointmentType); const date = text(body.date); const time = text(body.time); const vehicleId = text(body.vehicleId) || null; const message = text(body.message); const idempotencyKey = text(body.idempotencyKey) || crypto.randomUUID();
    if (!name || !email || !phone || !types.has(type) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time) || !body.termsAccepted || !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: 'Please complete every required appointment field and accept the terms.' }, { status: 400 });
    if (time > '23:59' || minutes(time) < 0 || date < localNow().slice(0, 10) || `${date}T${time}` <= localNow()) return NextResponse.json({ error: 'Please choose a future appointment time.' }, { status: 400 });
    const settings = await getPublicSettings();
    if (!withinBusinessHours(date, time, settings.businessHours)) return NextResponse.json({ error: 'That time is outside the dealership business hours.' }, { status: 400 });
    const client = createSupabaseAdminClient();
    const { data: allowed } = await client.rpc('consume_public_rate_limit', { p_key: `appointment:${email}`, p_window_seconds: 3600, p_limit: 5 });
    if (allowed === false) return NextResponse.json({ error: 'Too many appointment requests. Please try again later.' }, { status: 429 });
    if (vehicleId) { const { data: vehicle } = await client.from('published_vehicles').select('id').eq('id', vehicleId).maybeSingle(); if (!vehicle) return NextResponse.json({ error: 'That vehicle is no longer available for appointments.' }, { status: 400 }); }
    const { data: duplicate } = await client.from('appointments').select('id, reference').eq('idempotency_key', idempotencyKey).maybeSingle();
    if (duplicate) return NextResponse.json({ ok: true, reference: duplicate.reference });
    const { data: sameRequest } = await client.from('appointments').select('reference').eq('customer_email', email).eq('preferred_date', date).eq('preferred_time', time).in('status', ['Pending', 'Confirmed', 'Rescheduled']).maybeSingle();
    if (sameRequest) return NextResponse.json({ error: `You already have a request for this time (${sameRequest.reference}).` }, { status: 409 });
    const { count: conflicts } = await client.from('appointments').select('id', { count: 'exact', head: true }).eq('preferred_date', date).eq('preferred_time', time).in('status', ['Confirmed', 'Rescheduled']);
    if ((conflicts || 0) >= settings.appointmentCapacity) return NextResponse.json({ error: 'That time is already full. Please choose another time.' }, { status: 409 });
    const reference = `SM-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const { data: appointment, error } = await client.from('appointments').insert({ reference, customer_name: name, customer_email: email, customer_phone: phone, appointment_type: type, preferred_date: date, preferred_time: time, vehicle_id: vehicleId, message, idempotency_key: idempotencyKey }).select('*, vehicle:vehicles(year, make, model, trim)').single();
    if (error || !appointment) return NextResponse.json({ error: 'Unable to save your appointment right now.' }, { status: 503 });
    const adminSettings = await getAdminSettings().catch(() => settings);
    await Promise.all([sendAppointmentNotification(appointment, adminSettings, 'owner_new'), sendAppointmentNotification(appointment, settings, 'customer_received')]);
    return NextResponse.json({ ok: true, reference: appointment.reference }, { status: 201 });
  } catch (error) { console.error('Appointment request failed:', error instanceof Error ? error.message : error); return NextResponse.json({ error: 'Unable to save your appointment right now.' }, { status: 503 }); }
}
