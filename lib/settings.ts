import { createSupabaseAdminClient } from './supabase/admin';
import { createSupabasePublicClient } from './supabase/public';
import { dealership } from './dealership';
import type { BusinessHour } from './business-hours';

export type DealershipSettings = {
  name: string; category: string; phone: string; email: string; fax: string; address: string;
  streetAddress: string; city: string; state: string; zipCode: string; country: string;
  businessHours: BusinessHour[]; timezone: string; websiteUrl: string;
  facebookUrl: string; messengerUrl: string; instagramUrl: string; tiktokUrl: string; youtubeUrl: string; whatsappUrl: string;
  mapsUrl: string; directionsUrl: string; googlePlaceId: string; googleReviewsUrl: string; googleWriteReviewUrl: string;
  description: string; services: string[]; financingInfo: string; warrantyInfo: string;
  seoTitle: string; seoDescription: string; socialImageUrl: string; appointmentCapacity: number; appointmentNotificationEmail?: string;
};

export const defaultBusinessHours: BusinessHour[] = [
  { day: 'Monday', open: '09:00', close: '16:00' }, { day: 'Tuesday', open: '09:00', close: '16:00' },
  { day: 'Wednesday', open: '09:00', close: '16:00' }, { day: 'Thursday', open: '09:00', close: '16:00' },
  { day: 'Friday', open: '09:00', close: '17:00' }, { day: 'Saturday', open: '09:00', close: '13:00' },
  { day: 'Sunday', open: '', close: '', closed: true },
];

const officialMapsUrl = 'https://www.google.com/maps/search/?api=1&query=Singh+Motors+Tickfaw&query_place_id=ChIJATkmdA8ZJ4YRMbqMM5xjTok';
const officialDirectionsUrl = 'https://www.google.com/maps/dir/?api=1&destination=51299+Highway+51+S+Tickfaw+LA+70466';
const officialReviewsUrl = 'https://search.google.com/local/reviews?placeid=ChIJATkmdA8ZJ4YRMbqMM5xjTok';
const officialWriteReviewUrl = 'https://search.google.com/local/writereview?placeid=ChIJATkmdA8ZJ4YRMbqMM5xjTok';

function safeHttpsUrl(value: unknown) {
  const candidate = String(value || '').trim();
  if (!candidate) return '';
  try { return new URL(candidate).protocol === 'https:' ? candidate : ''; } catch { return ''; }
}

function safeTimezone(value: unknown, fallback: string) {
  const candidate = String(value || '').trim();
  if (!candidate) return fallback;
  try { new Intl.DateTimeFormat('en-US', { timeZone: candidate }).format(); return candidate; } catch { return fallback; }
}

function readServices(value: unknown, fallback: string[]) {
  return Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean).slice(0, 20) : fallback;
}

export function fallbackSettings(): DealershipSettings {
  return {
    name: dealership.name, category: 'Used Car Dealership', phone: '(985) 606-2551', email: 'singhmotors101@gmail.com', fax: '(985) 606-0737',
    address: '51299 Highway 51 S, Tickfaw, LA 70466', streetAddress: '51299 Highway 51 S', city: 'Tickfaw', state: 'Louisiana', zipCode: '70466', country: 'United States',
    businessHours: defaultBusinessHours, timezone: 'America/Chicago', websiteUrl: 'https://www.singhmotor.com',
    facebookUrl: '', messengerUrl: '', instagramUrl: '', tiktokUrl: '', youtubeUrl: '', whatsappUrl: '', mapsUrl: officialMapsUrl, directionsUrl: officialDirectionsUrl,
    googlePlaceId: 'ChIJATkmdA8ZJ4YRMbqMM5xjTok', googleReviewsUrl: officialReviewsUrl, googleWriteReviewUrl: officialWriteReviewUrl,
    description: 'Locally owned Singh Motors helps drivers in Tickfaw, Tangipahoa Parish, and surrounding Louisiana communities find a straightforward used-vehicle experience.',
    services: ['Used cars, SUVs, pickup trucks, and third-row vehicles', 'Buy Here, Pay Here financing', 'On-site mechanics', 'Extended warranty options'],
    financingInfo: 'Buy Here, Pay Here and other financing options may be available. Contact Singh Motors to discuss your situation. No credit inquiry is performed by the website financing form.',
    warrantyInfo: 'Extended warranty options may be available; ask the dealership for current coverage and terms.',
    seoTitle: 'Singh Motors | Used Cars in Tickfaw, Louisiana', seoDescription: 'Shop used cars, SUVs, and trucks at Singh Motors in Tickfaw, Louisiana. Explore current inventory, financing options, and clear next steps.',
    socialImageUrl: '', appointmentCapacity: 1,
  };
}

function mapSettings(row: Record<string, unknown> | null | undefined): DealershipSettings {
  const fallback = fallbackSettings();
  if (!row) return fallback;
  const hours = Array.isArray(row.business_hours) ? row.business_hours.filter((item): item is BusinessHour => Boolean(item && typeof item === 'object')) : [];
  const streetAddress = String(row.street_address || fallback.streetAddress); const city = String(row.city || fallback.city); const state = String(row.state || fallback.state); const zipCode = String(row.zip_code || fallback.zipCode);
  return {
    ...fallback, name: String(row.name || fallback.name), category: String(row.category || fallback.category), phone: String(row.phone || fallback.phone), email: String(row.email || fallback.email), fax: String(row.fax || fallback.fax),
    address: String(row.address || [streetAddress, city, state, zipCode].filter(Boolean).join(', ')), streetAddress, city, state, zipCode, country: String(row.country || fallback.country),
    businessHours: hours.length ? hours : fallback.businessHours, timezone: safeTimezone(row.timezone, fallback.timezone), websiteUrl: safeHttpsUrl(row.website_url) || fallback.websiteUrl,
    facebookUrl: safeHttpsUrl(row.facebook_url), messengerUrl: safeHttpsUrl(row.messenger_url), instagramUrl: safeHttpsUrl(row.instagram_url), tiktokUrl: safeHttpsUrl(row.tiktok_url), youtubeUrl: safeHttpsUrl(row.youtube_url), whatsappUrl: safeHttpsUrl(row.whatsapp_url),
    mapsUrl: safeHttpsUrl(row.maps_url) || fallback.mapsUrl, directionsUrl: safeHttpsUrl(row.directions_url) || fallback.directionsUrl, googlePlaceId: String(row.google_place_id || fallback.googlePlaceId),
    googleReviewsUrl: safeHttpsUrl(row.google_reviews_url) || fallback.googleReviewsUrl, googleWriteReviewUrl: safeHttpsUrl(row.google_write_review_url) || fallback.googleWriteReviewUrl,
    description: String(row.description || fallback.description), services: readServices(row.services, fallback.services), financingInfo: String(row.financing_info || fallback.financingInfo), warrantyInfo: String(row.warranty_info || fallback.warrantyInfo),
    seoTitle: String(row.seo_title || fallback.seoTitle), seoDescription: String(row.seo_description || fallback.seoDescription), socialImageUrl: safeHttpsUrl(row.social_image_url), appointmentCapacity: Number(row.appointment_capacity || 1),
    ...(row.appointment_notification_email != null ? { appointmentNotificationEmail: String(row.appointment_notification_email || '') } : {}),
  };
}

const settingsColumns = 'id, name, category, phone, email, fax, address, street_address, city, state, zip_code, country, business_hours, facebook_url, messenger_url, instagram_url, tiktok_url, youtube_url, whatsapp_url, maps_url, directions_url, website_url, google_place_id, google_reviews_url, google_write_review_url, description, services, financing_info, warranty_info, seo_title, seo_description, social_image_url, timezone, appointment_capacity';

export async function getPublicSettings(): Promise<DealershipSettings> {
  try {
    const { data, error } = await createSupabasePublicClient().from('public_dealership_settings').select(settingsColumns).eq('id', true).maybeSingle();
    if (error) throw error;
    return mapSettings(data);
  } catch (error) {
    console.error('Public dealership settings query failed:', error instanceof Error ? error.message : 'unknown error');
    return fallbackSettings();
  }
}

export async function getAdminSettings(): Promise<DealershipSettings> {
  const { data, error } = await createSupabaseAdminClient().from('dealership_settings').select('*').eq('id', true).maybeSingle();
  if (error) throw error;
  return mapSettings(data);
}

function normalizeHours(value: unknown) {
  if (!Array.isArray(value) || value.length > 7) throw new Error('Business hours are invalid.');
  const seen = new Set<string>(); const allowedDays = new Set(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday-Friday']);
  return value.map((item) => {
    if (!item || typeof item !== 'object') throw new Error('Business hours are invalid.');
    const hour = item as Record<string, unknown>; const day = String(hour.day || '').trim(); const open = String(hour.open || '').trim(); const close = String(hour.close || '').trim();
    if (!day || !allowedDays.has(day) || seen.has(day) || day.length > 32 || (open && !/^\d{2}:\d{2}$/.test(open)) || (close && !/^\d{2}:\d{2}$/.test(close))) throw new Error('Business hours are invalid.');
    seen.add(day);
    return { day, open, close, closed: hour.closed === true };
  });
}

export function settingsPayload(input: Record<string, unknown>) {
  const url = (key: string) => { const value = String(input[key] || '').trim(); if (!value) return ''; const safe = safeHttpsUrl(value); if (!safe) throw new Error(`${key} must be a valid HTTPS URL.`); return safe; }; const email = String(input.email || '').trim().toLowerCase();
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new Error('Public email is invalid.');
  const googlePlaceId = String(input.googlePlaceId || '').trim(); if (googlePlaceId.length > 256) throw new Error('Google Place ID is invalid.');
  const timezone = String(input.timezone || 'America/Chicago').trim() || 'America/Chicago';
  try { new Intl.DateTimeFormat('en-US', { timeZone: timezone }).format(); } catch { throw new Error('Timezone is invalid.'); }
  return {
    id: true, name: String(input.name || '').trim(), category: String(input.category || '').trim() || 'Used Car Dealership', phone: String(input.phone || '').trim(), email, fax: String(input.fax || '').trim(), address: String(input.address || '').trim(),
    street_address: String(input.streetAddress || '').trim(), city: String(input.city || '').trim(), state: String(input.state || '').trim(), zip_code: String(input.zipCode || '').trim(), country: String(input.country || '').trim() || 'United States',
    business_hours: normalizeHours(input.businessHours), timezone, website_url: url('websiteUrl'), facebook_url: url('facebookUrl'), messenger_url: url('messengerUrl'), instagram_url: url('instagramUrl'), tiktok_url: url('tiktokUrl'), youtube_url: url('youtubeUrl'), whatsapp_url: url('whatsappUrl'), maps_url: url('mapsUrl'), directions_url: url('directionsUrl'),
    google_place_id: googlePlaceId, google_reviews_url: url('googleReviewsUrl'), google_write_review_url: url('googleWriteReviewUrl'), description: String(input.description || '').trim(), services: Array.isArray(input.services) ? input.services.map((item) => String(item).trim()).filter(Boolean).slice(0, 20) : [], financing_info: String(input.financingInfo || '').trim(), warranty_info: String(input.warrantyInfo || '').trim(), seo_title: String(input.seoTitle || '').trim(), seo_description: String(input.seoDescription || '').trim(), social_image_url: url('socialImageUrl'),
    appointment_notification_email: String(input.appointmentNotificationEmail || '').trim().toLowerCase(), appointment_capacity: Math.max(1, Math.min(20, Number(input.appointmentCapacity) || 1)),
  };
}
