import { NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { FinancingValidationError, normalizeFinancingRequest } from '@/lib/financing';

export const runtime = 'nodejs';

function clientAddress(request: Request) {
  return (request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown').trim().slice(0, 80);
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const client = createSupabaseAdminClient();
    const { data: allowed, error: rateLimitError } = await client.rpc('consume_public_rate_limit', { p_key: `financing:${clientAddress(request)}`, p_window_seconds: 3600, p_limit: 5 });
    if (rateLimitError) {
      console.error('Financing rate limit check failed');
      return NextResponse.json({ error: 'Unable to save your request right now.' }, { status: 503 });
    }
    if (allowed === false) return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });

    const values = normalizeFinancingRequest(body);
    if (values.vehicle_id) {
      const { data: vehicle } = await client.from('published_vehicles').select('id').eq('id', values.vehicle_id).maybeSingle();
      if (!vehicle) return NextResponse.json({ error: 'That vehicle is no longer available.' }, { status: 400 });
    }
    const { error } = await client.rpc('create_financing_request', {
      p_full_name: values.full_name,
      p_location: values.location,
      p_phone: values.phone,
      p_vehicle_id: values.vehicle_id,
      p_consent_to_contact: values.consent_to_contact,
      p_idempotency_key: values.idempotency_key,
    });
    if (error) {
      console.error('Financing request insert failed');
      return NextResponse.json({ error: 'Unable to save your request right now.' }, { status: 503 });
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    if (error instanceof FinancingValidationError) return NextResponse.json({ error: error.message }, { status: 400 });
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Please submit the form again.' }, { status: 400 });
    console.error('Financing request failed');
    return NextResponse.json({ error: 'Unable to save your request right now.' }, { status: 503 });
  }
}
