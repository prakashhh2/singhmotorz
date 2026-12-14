import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireStaffContext } from '@/lib/api-auth';
import { mapDbVehicle, normalizeVehicleFeatures } from '@/lib/vehicle-mapper';
import { isAllowedImageUrl, isTrustedMutationOrigin } from '@/lib/security';
import { apiFailure } from '@/lib/api-errors';

export const runtime = 'nodejs';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await requireStaffContext(request);
  if (context instanceof NextResponse) return context;
  const patch = await request.json();
  const allowed = ['year', 'make', 'model', 'trim', 'price', 'mileage', 'body_style', 'status', 'stock_number', 'vin', 'color', 'engine', 'transmission', 'drivetrain', 'fuel_type', 'description', 'features', 'down_payment', 'featured', 'cover_image_url'];
  const update: Record<string, unknown> = {};
  for (const key of allowed) if (patch[key] !== undefined) update[key] = patch[key];
  if (update.status && !['Draft', 'Available', 'Pending', 'Sold', 'Hidden'].includes(String(update.status))) return NextResponse.json({ error: 'That vehicle status is invalid.' }, { status: 400 });
  if (update.status === 'Sold') update.sold_at = new Date().toISOString();
  if (update.status && update.status !== 'Sold') update.sold_at = null;
  if (update.price !== undefined && (typeof update.price !== 'number' || update.price < 0)) return NextResponse.json({ error: 'Price must be a positive number.' }, { status: 400 });
  if (update.mileage !== undefined && (typeof update.mileage !== 'number' || update.mileage < 0)) return NextResponse.json({ error: 'Mileage must be zero or greater.' }, { status: 400 });
  if (update.year !== undefined && (typeof update.year !== 'number' || update.year < 1886 || update.year > 2100)) return NextResponse.json({ error: 'Year is invalid.' }, { status: 400 });
  if (update.features !== undefined && !Array.isArray(update.features)) return NextResponse.json({ error: 'Features must be a list.' }, { status: 400 });
  if (update.features !== undefined) update.features = normalizeVehicleFeatures(update.features);
  if (update.cover_image_url !== undefined && (typeof update.cover_image_url !== 'string' || !isAllowedImageUrl(update.cover_image_url))) return NextResponse.json({ error: 'Cover image URLs must use an approved HTTPS image host.' }, { status: 400 });
  const { data, error } = await context.supabase.from('vehicles').update(update).eq('id', id).select('*, vehicle_photos(*)').single();
  if (error) return apiFailure('Admin vehicle update failed', error, 400);
  revalidateTag('published-vehicles', 'max');
  revalidatePath('/', 'page'); revalidatePath('/inventory', 'page'); revalidatePath('/inventory/[slug]', 'page'); revalidatePath('/sitemap.xml');
  return NextResponse.json(mapDbVehicle(data, true));
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await requireStaffContext(request);
  if (context instanceof NextResponse) return context;
  const { data: photos } = await context.supabase.from('vehicle_photos').select('storage_path').eq('vehicle_id', id);
  if (photos?.length) await context.supabase.storage.from('vehicle-photos').remove(photos.map((photo) => photo.storage_path));
  const { error } = await context.supabase.from('vehicles').delete().eq('id', id);
  if (error) return apiFailure('Admin vehicle deletion failed', error, 400);
  revalidateTag('published-vehicles', 'max');
  revalidatePath('/', 'page'); revalidatePath('/inventory', 'page'); revalidatePath('/inventory/[slug]', 'page'); revalidatePath('/sitemap.xml');
  return NextResponse.json({ ok: true });
}
