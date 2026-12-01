import { NextResponse } from 'next/server';
import { createSupabasePublicClient } from '@/lib/supabase/public';

export const runtime = 'nodejs';

function text(value: unknown) { return typeof value === 'string' ? value.trim() : ''; }

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = text(body.name);
    const email = text(body.email).toLowerCase();
    const phone = text(body.phone);
    const message = text(body.message);
    const vehicleId = text(body.vehicleId) || null;
    if (!name || !email || !phone || !message || !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: 'Name, email, phone, and a valid message are required.' }, { status: 400 });
    if (vehicleId && !/^[0-9a-f-]{36}$/i.test(vehicleId)) return NextResponse.json({ error: 'That vehicle reference is invalid.' }, { status: 400 });
    const { error } = await createSupabasePublicClient().from('inquiries').insert({ name, email, phone, message, vehicle_id: vehicleId });
    if (error) {
      console.error('Inquiry insert failed:', error.message);
      return NextResponse.json({ error: 'Unable to save your inquiry right now.' }, { status: 503 });
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error('Inquiry request failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Unable to save your inquiry right now.' }, { status: 503 });
  }
}
