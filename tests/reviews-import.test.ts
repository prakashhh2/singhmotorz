import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeReview, parseReviewCsv, parseReviewJson, ReviewValidationError } from '../lib/reviews/import';

test('review JSON import preserves source text, rating, and publication fields', () => {
  const [review] = parseReviewJson([{ author_name: 'A Customer', rating: 4.5, review_text: 'Fast, honest service.', review_date: '2026-03-04', source: 'google', source_url: 'https://maps.google.com/review/1', external_review_id: 'review-1', is_published: true, is_featured: true }]);
  assert.equal(review.author_name, 'A Customer');
  assert.equal(review.rating, 4.5);
  assert.equal(review.review_text, 'Fast, honest service.');
  assert.equal(review.external_review_id, 'review-1');
  assert.equal(review.is_published, true);
  assert.equal(review.is_featured, true);
});

test('review CSV import handles quoted commas and optional fields', () => {
  const [review] = parseReviewCsv('author_name,rating,review_text,review_date,source,source_url,external_review_id\n"A Customer",5,"Great team, great car.",2026-03-04,manual,,');
  assert.equal(review.review_text, 'Great team, great car.');
  assert.equal(review.source, 'manual');
  assert.equal(review.external_review_id, null);
});

test('review import rejects unsafe URLs and invalid ratings', () => {
  assert.throws(() => normalizeReview({ author_name: 'Customer', rating: 6, review_text: 'No', review_date: '2026-03-04', source: 'google' }), ReviewValidationError);
  assert.throws(() => normalizeReview({ author_name: 'Customer', rating: 5, review_text: 'No', review_date: '2026-03-04', source: 'google', source_url: 'http://example.com' }), ReviewValidationError);
});
