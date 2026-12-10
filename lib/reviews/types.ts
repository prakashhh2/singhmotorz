export type ReviewProviderId = 'google' | 'facebook' | 'yelp' | 'dealerrater';
export type ReviewRecordSource = ReviewProviderId | 'manual' | 'other';

export type ReviewSource = {
  id?: string;
  provider: ReviewProviderId;
  profileUrl: string;
  externalId: string;
  enabled: boolean;
  displayOrder: number;
};

export type ReviewRating = {
  value: number;
  scale: 5;
  format: 'stars' | 'numeric';
  displayValue: string;
};

export type ReviewAttribution = {
  label: string;
  url?: string;
};

export type CustomerReview = {
  id: string;
  provider: ReviewProviderId;
  providerLabel: string;
  authorName: string;
  authorProfileUrl?: string;
  authorAvatarUrl?: string;
  rating: ReviewRating;
  text: string;
  publishedAt?: string;
  sourceUrl?: string;
  attribution: ReviewAttribution;
};

export type PublishedReview = {
  id: string;
  authorName: string;
  rating: ReviewRating;
  text: string;
  publishedAt: string;
  source: ReviewRecordSource;
  sourceUrl?: string;
  attribution: ReviewAttribution;
  isFeatured: boolean;
};

export type ReviewProviderResult = {
  provider: ReviewProviderId;
  label: string;
  supported: boolean;
  status: 'ok' | 'unconfigured' | 'unsupported' | 'error';
  rating?: ReviewRating;
  reviewCount?: number;
  reviews: CustomerReview[];
  readAllUrl?: string;
  leaveReviewUrl?: string;
  profileUrl?: string;
  attribution: ReviewAttribution;
  message?: string;
};

export type ReviewSectionData = {
  reviews: PublishedReview[];
  error?: string;
};

export type ProviderConfiguration = {
  supported: boolean;
  ready: boolean;
  missing: string[];
};

export type ReviewProvider = {
  id: ReviewProviderId;
  label: string;
  description: string;
  getConfiguration: (source: ReviewSource) => ProviderConfiguration;
  fetchReviews: (source: ReviewSource) => Promise<ReviewProviderResult>;
};
