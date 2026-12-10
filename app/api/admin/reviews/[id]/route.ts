import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getStaffContext } from '@/lib/api-auth';
import { apiFailure } from '@/lib/api-errors';
import { isTrustedMutationOrigin } from '@/lib/security';

export const runtime = 'nodejs';

async function reviewId(params: Promise<{ id: string }>) {
  const id = (await params).id;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) ? id : null;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  try {
    const id = await reviewId(params);
    if (!id) return NextResponse.json({ error: 'Review ID is invalid.' }, { status: 400 });
    const body = await request.json() as Record<string, unknown>;
    const update: Record<string, boolean> = {};
    if (typeof body.isPublished === 'boolean') update.is_published = body.isPublished;
    if (typeof body.isFeatured === 'boolean') update.is_featured = body.isFeatured;
    if (!Object.keys(update).length) return NextResponse.json({ error: 'A publish or feature value is required.' }, { status: 400 });
    const { data, error } = await context.supabase.from('reviews').update(update).eq('id', id).select('*').single();
    if (error) return apiFailure('Admin review update failed', error, 400);
    revalidatePath('/', 'page');
    return NextResponse.json(data);
  } catch (error) { return apiFailure('Admin review update failed', error, 400); }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  const id = await reviewId(params);
  if (!id) return NextResponse.json({ error: 'Review ID is invalid.' }, { status: 400 });
  const { error } = await context.supabase.from('reviews').delete().eq('id', id);
  if (error) return apiFailure('Admin review deletion failed', error, 400);
  revalidatePath('/', 'page');
  return NextResponse.json({ ok: true });
}
