import { NextResponse } from 'next/server';
import { getAdminReviewSources, getReviewSources, reviewSourcePayload } from '@/lib/reviews/sources';
import { getReviewProvider } from '@/lib/reviews/providers';
import { getStaffContext } from '@/lib/api-auth';
import { isTrustedMutationOrigin } from '@/lib/security';
import { apiFailure } from '@/lib/api-errors';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  try { return NextResponse.json({ sources: await getAdminReviewSources() }); }
  catch (error) { return apiFailure('Admin review source load failed', error); }
}

export async function PATCH(request: Request) {
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  try {
    const sources = reviewSourcePayload((await request.json()).sources);
    const { error } = await context.supabase.from('review_sources').upsert(sources, { onConflict: 'provider' });
    if (error) return apiFailure('Admin review source save failed', error, 400);
    return NextResponse.json({ ok: true, sources: await getAdminReviewSources() });
  } catch (error) { return apiFailure('Admin review source save failed', error, 400); }
}

export async function POST(request: Request) {
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  try {
    const providerId = (await request.json()).provider;
    const source = (await getReviewSources()).find((item) => item.provider === providerId);
    if (!source || !getReviewProvider(providerId).getConfiguration(source).ready) return NextResponse.json({ error: 'This review source is not configured.' }, { status: 400 });
    const result = await getReviewProvider(providerId).fetchReviews(source);
    return NextResponse.json({ status: result.status, message: result.message || (result.status === 'ok' ? 'Connection successful.' : 'Provider is not available.'), rating: result.rating, reviewCount: result.reviewCount });
  } catch (error) { return apiFailure('Admin review source check failed', error, 400); }
}
