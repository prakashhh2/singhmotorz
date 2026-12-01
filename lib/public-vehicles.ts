import { unstable_cache } from 'next/cache';
import { Vehicle } from './data';
import { mapDbVehicle } from './vehicle-mapper';
import { supabaseConfigured } from './supabase/config';
import { createSupabasePublicClient } from './supabase/public';

async function readPublishedVehicles(): Promise<Vehicle[]> {
  if (!supabaseConfigured) throw new Error('Supabase inventory is not configured.');

  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from('vehicles')
    .select('*, vehicle_photos(*)')
    .neq('status', 'Draft')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Supabase inventory query failed: ${error.message}`);
  return (data || []).map(mapDbVehicle);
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
