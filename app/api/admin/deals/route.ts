import { NextResponse } from 'next/server';
import { getStaffContext } from '@/lib/api-auth';
import { revalidatePath, revalidateTag } from 'next/cache';
import { isTrustedMutationOrigin } from '@/lib/security';
import { apiFailure } from '@/lib/api-errors';

export const runtime = 'nodejs';
const text = (value: unknown) => typeof value === 'string' ? value.trim() : '';
function payload(body: Record<string, unknown>) { return { vehicle_id: text(body.vehicleId), title: text(body.title), description: text(body.description), original_price: Number(body.originalPrice), discounted_price: Number(body.discountedPrice), starts_at: text(body.startsAt), expires_at: text(body.expiresAt), featured: Boolean(body.featured), active: body.active !== false }; }

export async function GET(request: Request) {
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  const { data, error } = await context.supabase.from('vehicle_deals').select('*, vehicle:vehicles(id, year, make, model, trim, status)').order('created_at', { ascending: false });
  if (error) return apiFailure('Admin deals list failed', error);
  return NextResponse.json(data || []);
}

export async function POST(request: Request) {
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  const data = payload(await request.json());
  if (!data.vehicle_id || !data.title || !data.starts_at || !data.expires_at || !Number.isFinite(data.original_price) || !Number.isFinite(data.discounted_price) || data.discounted_price < 0 || data.original_price <= data.discounted_price) return NextResponse.json({ error: 'Vehicle, title, valid dates, and a discounted price below the original are required.' }, { status: 400 });
  const { data: inserted, error } = await context.supabase.from('vehicle_deals').insert(data).select('*, vehicle:vehicles(id, year, make, model, trim, status)').single();
  if (error) return apiFailure('Admin deal creation failed', error, 400);
  revalidateTag('published-vehicles', 'max'); revalidatePath('/', 'page'); revalidatePath('/inventory', 'page');
  return NextResponse.json(inserted, { status: 201 });
}
