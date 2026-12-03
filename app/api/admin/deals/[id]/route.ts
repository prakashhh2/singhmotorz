import { NextResponse } from 'next/server';
import { getStaffContext } from '@/lib/api-auth';
import { revalidatePath, revalidateTag } from 'next/cache';
import { isTrustedMutationOrigin } from '@/lib/security';
import { apiFailure } from '@/lib/api-errors';

export const runtime = 'nodejs';
const allowed = ['vehicle_id', 'title', 'description', 'original_price', 'discounted_price', 'starts_at', 'expires_at', 'featured', 'active'];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  const body = await request.json(); const update: Record<string, unknown> = {};
  for (const key of allowed) if (body[key] !== undefined) update[key] = body[key];
  if (update.original_price !== undefined) update.original_price = Number(update.original_price);
  if (update.discounted_price !== undefined) update.discounted_price = Number(update.discounted_price);
  const { data, error } = await context.supabase.from('vehicle_deals').update(update).eq('id', id).select('*, vehicle:vehicles(id, year, make, model, trim, status)').single();
  if (error) return apiFailure('Admin deal update failed', error, 400);
  revalidateTag('published-vehicles', 'max'); revalidatePath('/', 'page'); revalidatePath('/inventory', 'page');
  return NextResponse.json(data);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  const { error } = await context.supabase.from('vehicle_deals').delete().eq('id', id);
  if (error) return apiFailure('Admin deal deletion failed', error, 400);
  revalidateTag('published-vehicles', 'max'); revalidatePath('/', 'page'); revalidatePath('/inventory', 'page');
  return NextResponse.json({ ok: true });
}
