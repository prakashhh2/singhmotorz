import { NextResponse } from 'next/server';
import { requireStaffContext } from '@/lib/api-auth';
import { apiFailure } from '@/lib/api-errors';
import { isTrustedMutationOrigin } from '@/lib/security';

export const runtime = 'nodejs';
const bucket = 'vehicle-photos';
const maxBytes = 1024 * 1024;
const allowedTypes = new Set(['image/webp', 'image/jpeg']);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await requireStaffContext(request);
  if (context instanceof NextResponse) return context;
  try {
    const body = await request.json() as Record<string, unknown>;
    const vehicleId = typeof body.vehicleId === 'string' ? body.vehicleId : '';
    const contentType = typeof body.contentType === 'string' ? body.contentType.toLowerCase() : '';
    const size = typeof body.size === 'number' ? body.size : 0;
    if (!uuidPattern.test(vehicleId) || !allowedTypes.has(contentType) || !Number.isInteger(size) || size <= 0 || size > maxBytes) return NextResponse.json({ error: 'The optimized image is invalid or too large.' }, { status: 400 });
    const { data: allowed, error: rateLimitError } = await context.supabase.rpc('consume_public_rate_limit', { p_key: `vehicle-upload:${context.user.id}`, p_window_seconds: 3600, p_limit: 100 });
    if (rateLimitError) return apiFailure('Vehicle upload rate limit failed', rateLimitError);
    if (allowed === false) return NextResponse.json({ error: 'Upload limit reached. Please try again later.' }, { status: 429 });
    const { data: vehicle } = await context.supabase.from('vehicles').select('id').eq('id', vehicleId).maybeSingle();
    if (!vehicle) return NextResponse.json({ error: 'Vehicle not found.' }, { status: 404 });
    const { data: expired } = await context.supabase.from('vehicle_upload_sessions').select('storage_path').eq('status', 'Pending').lt('expires_at', new Date().toISOString()).limit(100);
    if (expired?.length) {
      await context.supabase.storage.from(bucket).remove(expired.map((item) => item.storage_path));
      await context.supabase.from('vehicle_upload_sessions').update({ status: 'Abandoned' }).in('storage_path', expired.map((item) => item.storage_path));
    }
    const extension = contentType === 'image/webp' ? 'webp' : 'jpg';
    const storagePath = `${vehicleId}/${crypto.randomUUID()}.${extension}`;
    const { data: session, error: sessionError } = await context.supabase.from('vehicle_upload_sessions').insert({ staff_user_id: context.user.id, vehicle_id: vehicleId, storage_path: storagePath, content_type: contentType, expected_size: size }).select('id, storage_path, content_type, expected_size, expires_at').single();
    if (sessionError || !session) return apiFailure('Vehicle upload session failed', sessionError || new Error('Upload session was not created'), 503);
    const { data: signed, error: signedError } = await context.supabase.storage.from(bucket).createSignedUploadUrl(storagePath, { upsert: false });
    if (signedError || !signed) {
      await context.supabase.from('vehicle_upload_sessions').delete().eq('id', session.id);
      return apiFailure('Vehicle signed upload URL failed', signedError || new Error('Signed upload URL was not created'), 503);
    }
    return NextResponse.json({ sessionId: session.id, path: signed.path, token: signed.token, contentType: session.content_type, expiresAt: session.expires_at });
  } catch (error) {
    return apiFailure('Vehicle upload signing failed', error, 400);
  }
}
