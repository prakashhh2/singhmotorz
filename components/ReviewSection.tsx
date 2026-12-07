'use client';

import Image from 'next/image';
import { ChevronLeft, ChevronRight, ExternalLink, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { CustomerReview, ReviewProviderResult, ReviewSectionData } from '@/lib/reviews/types';

const emptyProviders: ReviewProviderResult[] = [];

function Stars({ value }: { value: number }) {
  return <span className="review-stars" aria-label={`${value.toFixed(1)} out of 5 stars`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={15} fill={index < Math.round(value) ? 'currentColor' : 'none'} aria-hidden="true" />)}</span>;
}

function ReviewCard({ review }: { review: CustomerReview }) {
  const initials = review.authorName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const date = review.publishedAt ? new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(new Date(review.publishedAt)) : '';
  return <article className="review-card" aria-label={`Review by ${review.authorName}`}>
    <div className="review-card-top"><div className="review-author">{review.authorAvatarUrl ? <Image className="review-avatar" src={review.authorAvatarUrl} width={40} height={40} alt="" /> : <span className="review-avatar review-avatar-fallback" aria-hidden="true">{initials}</span>}<div><strong>{review.authorName}</strong>{date && <time dateTime={review.publishedAt}>{date}</time>}</div></div><Stars value={review.rating.value} /></div>
    <p className="review-card-text">{review.text || 'This customer left a star rating without a written comment.'}</p>
    <div className="review-card-footer"><a className="review-attribution" href={review.sourceUrl || review.attribution.url} target="_blank" rel="noreferrer" translate="no">{review.attribution.label} <ExternalLink size={12} aria-hidden="true" /></a>{review.authorProfileUrl && <a className="review-author-link" href={review.authorProfileUrl} target="_blank" rel="noreferrer">View reviewer</a>}</div>
  </article>;
}

function ProviderSummary({ provider }: { provider: ReviewProviderResult }) {
  return <div className="review-provider-summary"><div><span className="review-provider-label" translate={provider.provider === 'google' ? 'no' : undefined}>{provider.label}</span>{provider.rating && <div className="review-provider-rating"><strong>{provider.rating.displayValue}</strong><Stars value={provider.rating.value} /><span>{typeof provider.reviewCount === 'number' ? `${provider.reviewCount.toLocaleString()} reviews` : 'Verified customer reviews'}</span></div>}{!provider.rating && provider.message && <p className="review-provider-message">{provider.message}</p>}</div><div className="review-provider-actions">{provider.readAllUrl && <a className="button button-small button-outline" href={provider.readAllUrl} target="_blank" rel="noreferrer">Read all reviews <ExternalLink size={14} /></a>}{provider.leaveReviewUrl && <a className="button button-small button-green" href={provider.leaveReviewUrl} target="_blank" rel="noreferrer">Leave a review <ExternalLink size={14} /></a>}</div></div>;
}

export function ReviewSectionSkeleton() {
  return <section className="reviews-section" id="reviews" aria-labelledby="reviews-title"><div className="shell reviews-layout"><div><p className="home-eyebrow home-eyebrow-dark">Customer voices</p><h2 id="reviews-title">Real words<br /><em>matter.</em></h2><p className="reviews-copy">Loading verified customer feedback…</p></div><div className="review-loading-grid" aria-hidden="true"><span /><span /><span /></div></div></section>;
}

export default function ReviewSection({ fallbackProfileUrl }: { fallbackProfileUrl?: string }) {
  const [data, setData] = useState<ReviewSectionData | null>(null);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/reviews', { cache: 'no-store' }).then(async (response) => {
      const result = await response.json() as ReviewSectionData & { error?: string };
      if (!response.ok || result.error) throw new Error(result.error || 'Unable to load verified reviews.');
      if (active) setData(result);
    }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load verified reviews.'); });
    return () => { active = false; };
  }, []);

  const providers = data?.providers ?? emptyProviders;
  const reviews = useMemo(() => providers.flatMap((provider) => provider.reviews), [providers]);
  const currentReview = reviews[activeIndex];
  const hasProviderLinks = providers.some((provider) => provider.readAllUrl || provider.leaveReviewUrl);

  function move(delta: number) { setActiveIndex((current) => (current + delta + reviews.length) % reviews.length); }

  return <section className="reviews-section" id="reviews" aria-labelledby="reviews-title"><div className="shell reviews-layout"><div><p className="home-eyebrow home-eyebrow-dark">Customer voices</p><h2 id="reviews-title">Real words<br /><em>matter.</em></h2><p className="reviews-copy">Authentic feedback from the platforms where our customers share their experience.</p>{fallbackProfileUrl && !hasProviderLinks && <a className="home-text-link" href={fallbackProfileUrl} target="_blank" rel="noreferrer">See our review profile <ExternalLink size={15} /></a>}{error && <p className="review-error" role="status">{error}</p>}{!error && data && !providers.length && <p className="review-note">Verified review sources are being connected.</p>}</div><div className="reviews-content">{error ? <div className="review-empty-state"><strong>Reviews are temporarily unavailable.</strong><p>Our inventory and dealership services are still available. Please check back shortly.</p></div> : !data ? <div className="review-loading-grid" aria-label="Loading reviews"><span /><span /><span /></div> : <>{providers.map((provider) => <ProviderSummary key={provider.provider} provider={provider} />)}{currentReview ? <div className="review-carousel" role="region" aria-roledescription="carousel" aria-label="Customer reviews"><ReviewCard review={currentReview} /><div className="review-carousel-controls"><button type="button" className="review-control" onClick={() => move(-1)} aria-label="Previous review"><ChevronLeft size={18} /></button><span aria-live="polite">{activeIndex + 1} of {reviews.length}</span><button type="button" className="review-control" onClick={() => move(1)} aria-label="Next review"><ChevronRight size={18} /></button></div><p className="review-order-note">Showing up to five reviews per provider in the order supplied by each platform.</p></div> : <div className="review-empty-state"><strong>No written reviews are available yet.</strong><p>Visit an official provider profile to see the latest customer feedback.</p></div>}</>}</div></div></section>;
}
