import type { CustomerReview, ReviewProvider, ReviewProviderResult, ReviewRating, ReviewSource } from './types';

const endpoint = 'https://places.googleapis.com/v1/places/';
const fieldMask = [
  'id',
  'displayName',
  'rating',
  'userRatingCount',
  'reviews',
  'googleMapsLinks.reviewsUri',
  'googleMapsLinks.writeAReviewUri',
].join(',');
const requestTimeoutMs = 5_000;

type GoogleReview = {
  name?: string;
  rating?: number;
  text?: { text?: string };
  publishTime?: string;
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string };
  googleMapsUri?: string;
};

type GooglePlace = {
  id?: string;
  rating?: number;
  userRatingCount?: number;
  reviews?: GoogleReview[];
  googleMapsLinks?: { reviewsUri?: string; writeAReviewUri?: string };
};

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value) return false;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
}

function rating(value: unknown): ReviewRating | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 1 || value > 5) return undefined;
  return { value, scale: 5, format: 'stars', displayValue: value.toFixed(1) };
}

function publishedAt(value: unknown) {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) return undefined;
  return new Date(value).toISOString();
}

function baseResult(source: ReviewSource): Pick<ReviewProviderResult, 'provider' | 'label' | 'supported' | 'reviews' | 'profileUrl' | 'attribution'> {
  return {
    provider: 'google',
    label: 'Google Maps',
    supported: true,
    reviews: [],
    ...(source.profileUrl ? { profileUrl: source.profileUrl } : {}),
    attribution: { label: 'Google Maps', ...(source.profileUrl ? { url: source.profileUrl } : {}) },
  };
}

function configuration(source: ReviewSource) {
  const placeId = source.externalId || process.env.GOOGLE_PLACE_ID || '';
  return {
    supported: true,
    ready: Boolean(process.env.GOOGLE_PLACES_API_KEY && placeId),
    missing: [
      ...(!process.env.GOOGLE_PLACES_API_KEY ? ['GOOGLE_PLACES_API_KEY'] : []),
      ...(!placeId ? ['GOOGLE_PLACE_ID'] : []),
    ],
  };
}

async function fetchReviews(source: ReviewSource): Promise<ReviewProviderResult> {
  const result = baseResult(source);
  const config = configuration(source);
  if (!config.ready) return { ...result, status: 'unconfigured', message: 'Google Places is not configured.' };

  const placeId = source.externalId || process.env.GOOGLE_PLACE_ID as string;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);
  try {
    const response = await fetch(`${endpoint}${encodeURIComponent(placeId)}`, {
      headers: { 'X-Goog-Api-Key': process.env.GOOGLE_PLACES_API_KEY as string, 'X-Goog-FieldMask': fieldMask },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!response.ok) {
      const status = response.status === 401 || response.status === 403 ? 'Google Places credentials were rejected.' : response.status === 429 ? 'Google Places quota is temporarily exhausted.' : 'Google Places is temporarily unavailable.';
      return { ...result, status: 'error', message: status };
    }
    const place = await response.json() as GooglePlace;
    const reviews = Array.isArray(place.reviews) ? place.reviews : [];
    const readAllUrl = isHttpsUrl(place.googleMapsLinks?.reviewsUri) ? place.googleMapsLinks?.reviewsUri : source.profileUrl || undefined;
    const leaveReviewUrl = isHttpsUrl(place.googleMapsLinks?.writeAReviewUri) ? place.googleMapsLinks?.writeAReviewUri : readAllUrl;
    const normalized = reviews.map((review, index): CustomerReview => ({
      id: review.name || `google-review-${index}`,
      provider: 'google',
      providerLabel: 'Google Maps',
      authorName: review.authorAttribution?.displayName || 'Google reviewer',
      ...(isHttpsUrl(review.authorAttribution?.uri) ? { authorProfileUrl: review.authorAttribution?.uri } : {}),
      ...(isHttpsUrl(review.authorAttribution?.photoUri) ? { authorAvatarUrl: review.authorAttribution?.photoUri } : {}),
      rating: rating(review.rating) || { value: 0, scale: 5, format: 'stars', displayValue: '—' },
      text: typeof review.text?.text === 'string' ? review.text.text : '',
      ...(publishedAt(review.publishTime) ? { publishedAt: publishedAt(review.publishTime) } : {}),
      ...(isHttpsUrl(review.googleMapsUri) ? { sourceUrl: review.googleMapsUri } : readAllUrl ? { sourceUrl: readAllUrl } : {}),
      attribution: { label: 'Google Maps', ...(readAllUrl ? { url: readAllUrl } : {}) },
    }));
    return {
      ...result,
      status: 'ok',
      ...(rating(place.rating) ? { rating: rating(place.rating) } : {}),
      ...(typeof place.userRatingCount === 'number' && Number.isInteger(place.userRatingCount) && place.userRatingCount >= 0 ? { reviewCount: place.userRatingCount } : {}),
      reviews: normalized,
      ...(readAllUrl ? { readAllUrl } : {}),
      ...(leaveReviewUrl ? { leaveReviewUrl } : {}),
      attribution: { label: 'Google Maps', ...(readAllUrl ? { url: readAllUrl } : {}) },
    };
  } catch (error) {
    console.error('Google review provider failed:', error instanceof Error ? error.message : 'unknown error');
    return { ...result, status: 'error', message: 'Google Places is temporarily unavailable.' };
  } finally {
    clearTimeout(timeout);
  }
}

export const googleReviewProvider: ReviewProvider = {
  id: 'google',
  label: 'Google Maps',
  description: 'Google Business Profile reviews through Places API (New).',
  getConfiguration: configuration,
  fetchReviews,
};
