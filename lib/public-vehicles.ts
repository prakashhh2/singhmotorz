import { unstable_cache } from 'next/cache';
import { Vehicle } from './data';
import { mapDbVehicle } from './vehicle-mapper';
import { supabaseConfigured } from './supabase/config';
import { createSupabasePublicClient } from './supabase/public';

async function readPublishedVehicles(): Promise<Vehicle[]> {
  if (!supabaseConfigured) throw new Error('Supabase inventory is not configured.');

  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from('published_vehicles')
    .select('id, slug, year, make, model, trim, price, mileage, body_style, status, stock_number, color, engine, transmission, drivetrain, fuel_type, mpg_city, mpg_highway, description, features, down_payment, featured, cover_image_url, created_at, updated_at')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Supabase inventory query failed: ${error.message}`);
  const ids = (data || []).map((row) => row.id).filter(Boolean);
  const { data: photos, error: photosError } = ids.length
    ? await supabase.from('published_vehicle_photos').select('vehicle_id, public_url, sort_order').in('vehicle_id', ids).order('sort_order')
    : { data: [], error: null };
  if (photosError) throw new Error(`Supabase vehicle photos query failed: ${photosError.message}`);
  const { data: deals, error: dealsError } = ids.length
    ? await supabase.from('active_vehicle_deals').select('id, vehicle_id, title, description, original_price, discounted_price, starts_at, expires_at, featured, active').in('vehicle_id', ids)
    : { data: [], error: null };
  if (dealsError) throw new Error(`Supabase deals query failed: ${dealsError.message}`);
  const dealByVehicle = new Map((deals || []).map((deal) => [deal.vehicle_id, deal]));
  const photosByVehicle = new Map<string, Array<Record<string, unknown>>>();
  for (const photo of photos || []) photosByVehicle.set(photo.vehicle_id, [...(photosByVehicle.get(photo.vehicle_id) || []), photo]);
  return (data || []).map((row) => mapDbVehicle({ ...row, vehicle_photos: photosByVehicle.get(row.id), deal: dealByVehicle.get(row.id) }));
}

const getCachedPublishedVehicles = unstable_cache(readPublishedVehicles, ['published-vehicles'], {
  revalidate: 60,
  tags: ['published-vehicles'],
});

export function getInventoryConfigurationError() {
  return supabaseConfigured ? null : 'Supabase inventory is not configured.';
}

export async function getPublishedVehicles() {
  return process.env.NODE_ENV === 'production' ? getCachedPublishedVehicles() : readPublishedVehicles();
}
