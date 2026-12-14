import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireStaffContext } from '@/lib/api-auth';
import { apiFailure } from '@/lib/api-errors';
import { isTrustedMutationOrigin } from '@/lib/security';

export const runtime = 'nodejs';
const bucket = 'vehicle-photos';
const maxUploadBytes = 1024 * 1024;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type UploadSession = { id: string; storage_path: string; content_type: 'image/webp' | 'image/jpeg'; expected_size: number };
type StoredObject = { name: string; metadata?: { size?: number | string; mimetype?: string } };

async function findStoredObject(client: SupabaseClient, path: string, expectedSize: number, contentType: string) {
  const slash = path.lastIndexOf('/');
  const folder = slash > 0 ? path.slice(0, slash) : '';
  const name = path.slice(slash + 1);
  const { data, error } = await client.storage.from(bucket).list(folder, { search: name, limit: 10 });
  if (error) return false;
  const object = (data as StoredObject[] | null)?.find((entry) => entry.name === name);
  if (!object) return false;
  const size = Number(object.metadata?.size);
  const mime = String(object.metadata?.mimetype || '').toLowerCase();
  return Number.isInteger(size) && size > 0 && size <= maxUploadBytes && size === expectedSize && mime === contentType;
}

function invalidId(value: unknown) { return typeof value !== 'string' || !uuidPattern.test(value); }

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await requireStaffContext(request);
  if (context instanceof NextResponse) return context;
  try {
    if (invalidId(id)) return NextResponse.json({ error: 'Vehicle reference is invalid.' }, { status: 400 });
    const body = await request.json() as { uploads?: Array<{ sessionId?: string; isCover?: boolean }>; coverSessionId?: string };
    const uploads = Array.isArray(body.uploads) ? body.uploads : [];
    if (!uploads.length || uploads.length > 20 || uploads.some((upload) => invalidId(upload.sessionId))) return NextResponse.json({ error: 'Uploaded photos are invalid.' }, { status: 400 });
    const sessionIds = uploads.map((upload) => upload.sessionId as string);
    if (new Set(sessionIds).size !== sessionIds.length) return NextResponse.json({ error: 'A photo was selected more than once.' }, { status: 400 });
    if (body.coverSessionId && !sessionIds.includes(body.coverSessionId)) return NextResponse.json({ error: 'The cover photo selection is invalid.' }, { status: 400 });
    const { data: vehicle } = await context.supabase.from('vehicles').select('id').eq('id', id).maybeSingle();
    if (!vehicle) return NextResponse.json({ error: 'Vehicle not found.' }, { status: 404 });
    const { data: sessions, error: sessionError } = await context.supabase.from('vehicle_upload_sessions').select('id, storage_path, content_type, expected_size').in('id', sessionIds).eq('vehicle_id', id).eq('staff_user_id', context.user.id).eq('status', 'Pending').gt('expires_at', new Date().toISOString());
    if (sessionError) return apiFailure('Vehicle upload session lookup failed', sessionError);
    if (!sessions || sessions.length !== sessionIds.length) return NextResponse.json({ error: 'One or more uploads are expired or unauthorized.' }, { status: 400 });
    for (const session of sessions as UploadSession[]) {
      if (!await findStoredObject(context.supabase, session.storage_path, session.expected_size, session.content_type)) return NextResponse.json({ error: 'One or more uploads could not be verified.' }, { status: 400 });
    }
    const { data: existing, error: existingError } = await context.supabase.from('vehicle_photos').select('id, public_url, is_cover').eq('vehicle_id', id).order('sort_order', { ascending: true });
    if (existingError) return apiFailure('Vehicle photo lookup failed', existingError);
    const coverSessionId = body.coverSessionId || (!existing?.length ? sessionIds[0] : null);
    const baseOrder = existing?.length || 0;
    const records = (sessions as UploadSession[]).sort((a, b) => sessionIds.indexOf(a.id) - sessionIds.indexOf(b.id)).map((session, index) => ({ vehicle_id: id, storage_path: session.storage_path, public_url: context.supabase.storage.from(bucket).getPublicUrl(session.storage_path).data.publicUrl, sort_order: baseOrder + index, is_cover: session.id === coverSessionId }));
    const { data: inserted, error: insertError } = await context.supabase.from('vehicle_photos').insert(records).select();
    if (insertError || !inserted) {
      await context.supabase.storage.from(bucket).remove(records.map((record) => record.storage_path));
      return apiFailure('Vehicle photo record failed', insertError || new Error('Photo records were not created'), 400);
    }
    const previousPhotoIds = (existing || []).map((photo) => photo.id).filter((photoId): photoId is string => Boolean(photoId));
    if (coverSessionId && previousPhotoIds.length) await context.supabase.from('vehicle_photos').update({ is_cover: false }).in('id', previousPhotoIds).eq('vehicle_id', id);
    await context.supabase.from('vehicle_upload_sessions').update({ status: 'Attached', attached_at: new Date().toISOString() }).in('id', sessionIds);
    const cover = inserted.find((photo) => photo.is_cover);
    if (cover) await context.supabase.from('vehicles').update({ cover_image_url: cover.public_url }).eq('id', id);
    revalidateTag('published-vehicles', 'max');
    revalidatePath('/', 'page'); revalidatePath('/inventory', 'page'); revalidatePath('/inventory/[slug]', 'page'); revalidatePath('/sitemap.xml');
    return NextResponse.json(inserted, { status: 201 });
  } catch (error) {
    return apiFailure('Vehicle photo attachment failed', error, 400);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await requireStaffContext(request);
  if (context instanceof NextResponse) return context;
  try {
    const body = await request.json() as { photos?: Array<{ id?: string }> };
    if (!Array.isArray(body.photos) || body.photos.length > 100 || body.photos.some((photo) => invalidId(photo.id))) return NextResponse.json({ error: 'Photo order is invalid.' }, { status: 400 });
    const ids = body.photos.map((photo) => photo.id as string);
    if (new Set(ids).size !== ids.length) return NextResponse.json({ error: 'A photo was selected more than once.' }, { status: 400 });
    const { data: photos, error } = await context.supabase.from('vehicle_photos').select('id, public_url').eq('vehicle_id', id).in('id', ids);
    if (error || !photos || photos.length !== ids.length) return NextResponse.json({ error: 'Photo order is invalid.' }, { status: 400 });
    await context.supabase.from('vehicle_photos').update({ is_cover: false }).eq('vehicle_id', id);
    for (let index = 0; index < ids.length; index += 1) {
      await context.supabase.from('vehicle_photos').update({ sort_order: index, is_cover: index === 0 }).eq('id', ids[index]).eq('vehicle_id', id);
    }
    const cover = photos.find((photo) => photo.id === ids[0]);
    await context.supabase.from('vehicles').update({ cover_image_url: cover?.public_url || null }).eq('id', id);
    revalidateTag('published-vehicles', 'max');
    revalidatePath('/', 'page'); revalidatePath('/inventory', 'page'); revalidatePath('/inventory/[slug]', 'page'); revalidatePath('/sitemap.xml');
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiFailure('Vehicle photo reorder failed', error, 400);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await requireStaffContext(request);
  if (context instanceof NextResponse) return context;
  try {
    const body = await request.json() as { id?: string };
    if (invalidId(id) || invalidId(body.id)) return NextResponse.json({ error: 'Photo reference is invalid.' }, { status: 400 });
    const { data: photo } = await context.supabase.from('vehicle_photos').select('id, storage_path').eq('id', body.id).eq('vehicle_id', id).maybeSingle();
    if (!photo) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });
    const { error } = await context.supabase.from('vehicle_photos').delete().eq('id', body.id).eq('vehicle_id', id);
    if (error) return apiFailure('Vehicle photo deletion failed', error, 400);
    await context.supabase.storage.from(bucket).remove([photo.storage_path]);
    const { data: next } = await context.supabase.from('vehicle_photos').select('id, public_url').eq('vehicle_id', id).order('sort_order', { ascending: true }).limit(1).maybeSingle();
    if (next) {
      await context.supabase.from('vehicle_photos').update({ is_cover: true }).eq('id', next.id).eq('vehicle_id', id);
      await context.supabase.from('vehicles').update({ cover_image_url: next.public_url }).eq('id', id);
    } else {
      await context.supabase.from('vehicles').update({ cover_image_url: null }).eq('id', id);
    }
    revalidateTag('published-vehicles', 'max');
    revalidatePath('/', 'page'); revalidatePath('/inventory', 'page'); revalidatePath('/inventory/[slug]', 'page'); revalidatePath('/sitemap.xml');
    return NextResponse.json({ ok: true });
  } catch (error) {
    return apiFailure('Vehicle photo deletion failed', error, 400);
  }
}
