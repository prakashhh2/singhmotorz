import { googleReviewProvider } from './google';
import type { ReviewProvider, ReviewProviderId, ReviewProviderResult, ReviewSource } from './types';

const providerDetails: Record<Exclude<ReviewProviderId, 'google'>, { label: string; description: string }> = {
  facebook: { label: 'Facebook', description: 'Reserved for an approved Facebook review integration.' },
  yelp: { label: 'Yelp', description: 'Reserved for an approved Yelp API or licensed widget.' },
  dealerrater: { label: 'DealerRater', description: 'Reserved for an approved DealerRater integration.' },
};

function unsupportedProvider(id: Exclude<ReviewProviderId, 'google'>): ReviewProvider {
  const detail = providerDetails[id];
  return {
    id,
    label: detail.label,
    description: detail.description,
    getConfiguration: (source) => ({ supported: false, ready: Boolean(source.profileUrl), missing: source.profileUrl ? [] : ['profileUrl'] }),
    async fetchReviews(source): Promise<ReviewProviderResult> {
      return {
        provider: id,
        label: detail.label,
        supported: false,
        status: source.profileUrl ? 'unsupported' : 'unconfigured',
        reviews: [],
        ...(source.profileUrl ? { profileUrl: source.profileUrl, readAllUrl: source.profileUrl, leaveReviewUrl: source.profileUrl } : {}),
        attribution: { label: detail.label, ...(source.profileUrl ? { url: source.profileUrl } : {}) },
        message: source.profileUrl ? 'Official API access is not enabled; use the provider profile link.' : 'Add the official provider profile URL before enabling this source.',
      };
    },
  };
}

export const reviewProviders: Record<ReviewProviderId, ReviewProvider> = {
  google: googleReviewProvider,
  facebook: unsupportedProvider('facebook'),
  yelp: unsupportedProvider('yelp'),
  dealerrater: unsupportedProvider('dealerrater'),
};

export function getReviewProvider(id: ReviewProviderId) {
  return reviewProviders[id];
}

export function providerCatalog() {
  return Object.values(reviewProviders);
}
