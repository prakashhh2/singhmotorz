import { NextResponse } from 'next/server';
import { getStaffContext } from '@/lib/api-auth';
import { isTrustedMutationOrigin, validateImageFile } from '@/lib/security';
import { apiFailure } from '@/lib/api-errors';

export const runtime = 'nodejs';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  const form = await request.formData();
  const files = form.getAll('photos').filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (!files.length) return NextResponse.json({ error: 'Choose at least one image.' }, { status: 400 });
  const { count } = await context.supabase.from('vehicle_photos').select('id', { count: 'exact', head: true }).eq('vehicle_id', id);
  const uploaded: Array<Record<string, unknown>> = [];
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const fileError = validateImageFile(file);
    if (fileError) return NextResponse.json({ error: fileError }, { status: 400 });
    const path = `${id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
    const upload = await context.supabase.storage.from('vehicle-photos').upload(path, file, { contentType: file.type, upsert: false });
    if (upload.error) return apiFailure('Vehicle photo upload failed', upload.error, 400);
    const publicUrl = context.supabase.storage.from('vehicle-photos').getPublicUrl(path).data.publicUrl;
    const { data, error } = await context.supabase.from('vehicle_photos').insert({ vehicle_id: id, storage_path: path, public_url: publicUrl, sort_order: (count || 0) + index, is_cover: !count && index === 0 }).select().single();
    if (error) return apiFailure('Vehicle photo record failed', error, 400);
    uploaded.push(data);
  }
  if (!count && uploaded[0]) await context.supabase.from('vehicles').update({ cover_image_url: uploaded[0].public_url }).eq('id', id);
  return NextResponse.json(uploaded, { status: 201 });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  const body = await request.json();
  if (!Array.isArray(body.photos)) return NextResponse.json({ error: 'Photo order is invalid.' }, { status: 400 });
  for (const [index, photo] of body.photos.entries()) await context.supabase.from('vehicle_photos').update({ sort_order: index, is_cover: index === 0 }).eq('id', photo.id).eq('vehicle_id', id);
  const cover = body.photos[0]?.public_url || null;
  await context.supabase.from('vehicles').update({ cover_image_url: cover }).eq('id', id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  const body = await request.json();
  const { data: photo } = await context.supabase.from('vehicle_photos').select('storage_path').eq('id', body.id).eq('vehicle_id', id).maybeSingle();
  if (!photo) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });
  await context.supabase.storage.from('vehicle-photos').remove([photo.storage_path]);
  const { error } = await context.supabase.from('vehicle_photos').delete().eq('id', body.id).eq('vehicle_id', id);
  if (error) return apiFailure('Vehicle photo deletion failed', error, 400);
  const { data: next } = await context.supabase.from('vehicle_photos').select('public_url').eq('vehicle_id', id).order('sort_order').limit(1).maybeSingle();
  await context.supabase.from('vehicles').update({ cover_image_url: next?.public_url || null }).eq('id', id);
  return NextResponse.json({ ok: true });
}
