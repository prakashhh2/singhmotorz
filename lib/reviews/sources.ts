import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabasePublicClient } from '@/lib/supabase/public';
import { getReviewProvider, providerCatalog } from './providers';
import { mapPublishedReview } from './repository';
import type { ProviderConfiguration, ReviewProviderId, ReviewSectionData, ReviewSource } from './types';

const providerIds = new Set<ReviewProviderId>(['google', 'facebook', 'yelp', 'dealerrater']);

function mapSource(row: Record<string, unknown>): ReviewSource | null {
  const provider = typeof row.provider === 'string' && providerIds.has(row.provider as ReviewProviderId) ? row.provider as ReviewProviderId : null;
  if (!provider) return null;
  const profileUrl = typeof row.profile_url === 'string' ? row.profile_url : '';
  let safeProfileUrl = '';
  try { if (profileUrl && new URL(profileUrl).protocol === 'https:') safeProfileUrl = profileUrl; } catch { /* Ignore invalid legacy configuration. */ }
  return {
    id: typeof row.id === 'string' ? row.id : undefined,
    provider,
    profileUrl: safeProfileUrl,
    externalId: typeof row.external_id === 'string' ? row.external_id : '',
    enabled: row.enabled === true,
    displayOrder: Number.isInteger(row.display_order) ? Number(row.display_order) : 0,
  };
}

export async function getReviewSources() {
  const { data, error } = await createSupabaseAdminClient().from('review_sources').select('id, provider, profile_url, external_id, enabled, display_order').order('display_order', { ascending: true }).order('provider', { ascending: true });
  if (error) throw error;
  return (data || []).map((row) => mapSource(row as Record<string, unknown>)).filter((source): source is ReviewSource => Boolean(source));
}

export async function getAdminReviewSources() {
  const saved = await getReviewSources();
  return providerCatalog().map((provider) => {
    const source = saved.find((item) => item.provider === provider.id) || { provider: provider.id, profileUrl: '', externalId: '', enabled: false, displayOrder: 0 };
    const configuration = provider.getConfiguration(source);
    return { ...source, label: provider.label, description: provider.description, configuration };
  });
}

export function reviewSourcePayload(input: unknown) {
  if (!Array.isArray(input) || input.length > providerIds.size) throw new Error('Review source settings are invalid.');
  const seen = new Set<string>();
  return input.map((item) => {
    if (!item || typeof item !== 'object') throw new Error('Review source settings are invalid.');
    const value = item as Record<string, unknown>;
    const provider = typeof value.provider === 'string' && providerIds.has(value.provider as ReviewProviderId) ? value.provider as ReviewProviderId : null;
    if (!provider) throw new Error('Review provider is invalid.');
    if (seen.has(provider)) throw new Error('Each review provider may only appear once.');
    seen.add(provider);
    const profileUrl = typeof value.profileUrl === 'string' ? value.profileUrl.trim() : '';
    if (profileUrl) {
      let parsed: URL;
      try { parsed = new URL(profileUrl); } catch { throw new Error('Review profile URLs must be valid HTTPS URLs.'); }
      if (parsed.protocol !== 'https:') throw new Error('Review profile URLs must use HTTPS.');
    }
    const externalId = typeof value.externalId === 'string' ? value.externalId.trim() : '';
    if (externalId.length > 256) throw new Error('Review provider identifiers are too long.');
    const displayOrder = Number(value.displayOrder);
    if (!Number.isInteger(displayOrder) || displayOrder < 0 || displayOrder > 1000) throw new Error('Review display order is invalid.');
    return { provider, profile_url: profileUrl, external_id: externalId, enabled: value.enabled === true, display_order: displayOrder };
  });
}

export async function getPublicReviewSection(): Promise<ReviewSectionData> {
  try {
    const { data, error } = await createSupabasePublicClient().from('published_reviews')
      .select('id, author_name, rating, review_text, review_date, source, source_url, is_featured')
      .order('is_featured', { ascending: false })
      .order('review_date', { ascending: false });
    if (error) throw error;
    return { reviews: (data || []).map((row) => mapPublishedReview(row as Record<string, unknown>)).filter((review): review is NonNullable<typeof review> => Boolean(review)) };
  } catch (error) {
    console.error('Review sources query failed:', error instanceof Error ? error.message : 'unknown error');
    return { reviews: [], error: 'Reviews are temporarily unavailable.' };
  }
}

export async function getProviderConfiguration(providerId: ReviewProviderId, source: ReviewSource): Promise<ProviderConfiguration> {
  return getReviewProvider(providerId).getConfiguration(source);
}
