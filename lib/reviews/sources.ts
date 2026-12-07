import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { getReviewProvider, providerCatalog } from './providers';
import type { ProviderConfiguration, ReviewProviderId, ReviewProviderResult, ReviewSectionData, ReviewSource } from './types';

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
    const sources = (await getReviewSources()).filter((source) => source.enabled).sort((a, b) => a.displayOrder - b.displayOrder);
    const providers = await Promise.all(sources.map(async (source): Promise<ReviewProviderResult> => {
      try { return await getReviewProvider(source.provider).fetchReviews(source); }
      catch (error) { console.error(`Review provider ${source.provider} failed:`, error instanceof Error ? error.message : 'unknown error'); return { provider: source.provider, label: source.provider, supported: false, status: 'error', reviews: [], attribution: { label: source.provider }, message: 'Review provider is temporarily unavailable.' }; }
    }));
    return { providers };
  } catch (error) {
    console.error('Review sources query failed:', error instanceof Error ? error.message : 'unknown error');
    return { providers: [], error: 'Review sources are temporarily unavailable.' };
  }
}

export async function getProviderConfiguration(providerId: ReviewProviderId, source: ReviewSource): Promise<ProviderConfiguration> {
  return getReviewProvider(providerId).getConfiguration(source);
}
