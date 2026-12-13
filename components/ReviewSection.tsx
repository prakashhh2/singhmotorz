import { ExternalLink } from 'lucide-react';
import ReviewCarousel from './ReviewCarousel';
import { getPublicReviewSection } from '@/lib/reviews/sources';

function GoogleWordmark() {
  return <span className="google-wordmark" aria-label="Google" translate="no"><span>G</span><span>o</span><span>o</span><span>g</span><span>l</span><span>e</span></span>;
}

export default async function ReviewSection({ googleReviewsUrl, googleWriteReviewUrl, fallbackProfileUrl }: { googleReviewsUrl?: string; googleWriteReviewUrl?: string; fallbackProfileUrl?: string }) {
  const data = await getPublicReviewSection();
  const reviewsUrl = googleReviewsUrl || fallbackProfileUrl;
  const writeReviewUrl = googleWriteReviewUrl || reviewsUrl;
  const hasGoogleReviews = data.reviews.some((review) => review.source === 'google');
  return <section className="reviews-section" id="reviews" aria-labelledby="reviews-title"><div className="shell review-section-inner"><header className="review-section-heading"><p className="home-eyebrow home-eyebrow-dark">The Singh Motors experience</p><h2 id="reviews-title">Driven by trust.<br /><em>Backed by real people.</em></h2><p>Real stories from customers who chose Singh Motors.</p></header>{hasGoogleReviews && <div className="google-review-summary"><GoogleWordmark /><span className="google-summary-divider" aria-hidden="true" /><span className="google-summary-label">Published customer reviews</span></div>}<div className="reviews-content">{data.error ? <div className="review-empty-state" role="status"><strong>Reviews are temporarily unavailable.</strong><p>Please check back shortly.</p></div> : data.reviews.length ? <ReviewCarousel reviews={data.reviews} /> : <div className="review-empty-state"><strong>No published reviews yet.</strong><p>Customer stories will appear here once they are approved by staff.</p></div>}</div>{reviewsUrl && <div className="review-section-actions"><a className="button button-small button-dark" href={reviewsUrl} target="_blank" rel="noreferrer">Read all Google reviews <ExternalLink size={14} /></a>{writeReviewUrl && <a className="button button-small button-outline" href={writeReviewUrl} target="_blank" rel="noreferrer">Write a review <ExternalLink size={14} /></a>}</div>}</div></section>;
}
