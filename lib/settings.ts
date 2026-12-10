import { createSupabaseAdminClient } from './supabase/admin';
import { createSupabasePublicClient } from './supabase/public';
import { dealership } from './dealership';

export type BusinessHour = { day: string; open: string; close: string; closed?: boolean };

export type DealershipSettings = {
  name: string;
  phone: string;
  email: string;
  address: string;
  businessHours: BusinessHour[];
  facebookUrl: string;
  instagramUrl: string;
  mapsUrl: string;
  googleReviewsUrl: string;
  description: string;
  timezone: string;
  appointmentCapacity: number;
  appointmentNotificationEmail?: string;
};

const fallbackHours: BusinessHour[] = [
  { day: 'Monday-Friday', open: '09:00', close: '18:00' },
  { day: 'Saturday', open: '09:00', close: '15:00' },
  { day: 'Sunday', open: '', close: '', closed: true },
];

function safeHttpsUrl(value: unknown) {
  const candidate = String(value || '').trim();
  if (!candidate) return '';
  try { return new URL(candidate).protocol === 'https:' ? candidate : ''; } catch { return ''; }
}

export function fallbackSettings(): DealershipSettings {
  return {
    name: dealership.name, phone: dealership.phone, email: dealership.email, address: dealership.address,
    businessHours: fallbackHours, facebookUrl: dealership.facebookUrl, instagramUrl: '', mapsUrl: dealership.mapsUrl,
    googleReviewsUrl: dealership.googleReviewsUrl,
    description: 'Quality vehicles. Clear answers.', timezone: 'America/Chicago', appointmentCapacity: 1,
  };
}

function mapSettings(row: Record<string, unknown> | null | undefined): DealershipSettings {
  const fallback = fallbackSettings();
  if (!row) return fallback;
  const hours = Array.isArray(row.business_hours) ? row.business_hours.filter((item): item is BusinessHour => Boolean(item && typeof item === 'object')) : [];
  return {
    name: String(row.name || fallback.name), phone: String(row.phone || ''), email: String(row.email || ''), address: String(row.address || ''),
    businessHours: hours.length ? hours : fallback.businessHours, facebookUrl: String(row.facebook_url || ''), instagramUrl: String(row.instagram_url || ''),
    mapsUrl: safeHttpsUrl(row.maps_url), googleReviewsUrl: safeHttpsUrl(row.google_reviews_url) || fallback.googleReviewsUrl,
    description: String(row.description || fallback.description), timezone: String(row.timezone || 'America/Chicago'),
    appointmentCapacity: Number(row.appointment_capacity || 1),
    ...(row.appointment_notification_email != null ? { appointmentNotificationEmail: String(row.appointment_notification_email || '') } : {}),
  };
}

export async function getPublicSettings(): Promise<DealershipSettings> {
  try {
    const { data, error } = await createSupabasePublicClient().from('public_dealership_settings').select('id, name, phone, email, address, business_hours, facebook_url, instagram_url, maps_url, google_reviews_url, description, timezone, appointment_capacity').eq('id', true).maybeSingle();
    if (error) throw error;
    return mapSettings(data);
  } catch (error) {
    console.error('Public dealership settings query failed:', error instanceof Error ? error.message : error);
    return fallbackSettings();
  }
}

export async function getAdminSettings(): Promise<DealershipSettings> {
  const { data, error } = await createSupabaseAdminClient().from('dealership_settings').select('*').eq('id', true).maybeSingle();
  if (error) throw error;
  return mapSettings(data);
}

export function settingsPayload(input: Record<string, unknown>) {
  const hours = Array.isArray(input.businessHours) ? input.businessHours : [];
  return {
    id: true,
    name: String(input.name || '').trim(), phone: String(input.phone || '').trim(), email: String(input.email || '').trim().toLowerCase(),
    address: String(input.address || '').trim(), business_hours: hours, facebook_url: safeHttpsUrl(input.facebookUrl),
    instagram_url: safeHttpsUrl(input.instagramUrl), maps_url: safeHttpsUrl(input.mapsUrl),
    google_reviews_url: safeHttpsUrl(input.googleReviewsUrl),
    appointment_notification_email: String(input.appointmentNotificationEmail || '').trim().toLowerCase(),
    description: String(input.description || '').trim(), timezone: 'America/Chicago', appointment_capacity: Math.max(1, Math.min(20, Number(input.appointmentCapacity) || 1)),
  };
}
