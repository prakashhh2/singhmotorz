import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getPublicReviewSection } from '@/lib/reviews/sources';
import { createSupabaseAdminClient, supabaseAdminConfigured } from '@/lib/supabase/admin';

export const runtime = 'nodejs';

function requestKey(request: Request) {
  const address = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  return `reviews:${createHash('sha256').update(address).digest('hex')}`;
}

export async function GET(request: Request) {
  if (supabaseAdminConfigured) {
    const { data: allowed, error } = await createSupabaseAdminClient().rpc('consume_public_rate_limit', { p_key: requestKey(request), p_window_seconds: 300, p_limit: 30 });
    if (error) console.error('Review rate limit failed:', error.message);
    if (!error && allowed === false) return NextResponse.json({ error: 'Reviews are temporarily unavailable. Please try again later.' }, { status: 429, headers: { 'Cache-Control': 'no-store' } });
  }
  const result = await getPublicReviewSection();
  return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
}
