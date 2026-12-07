import assert from 'node:assert/strict';
import test from 'node:test';
import { googleReviewProvider } from '../lib/reviews/google';
import { getReviewProvider } from '../lib/reviews/providers';
import type { ReviewSource } from '../lib/reviews/types';

const source: ReviewSource = { provider: 'google', profileUrl: 'https://maps.google.com/example', externalId: 'ChIJexample', enabled: true, displayOrder: 0 };
const originalFetch = globalThis.fetch;
const originalKey = process.env.GOOGLE_PLACES_API_KEY;
const originalPlaceId = process.env.GOOGLE_PLACE_ID;

test.after(() => {
  globalThis.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.GOOGLE_PLACES_API_KEY;
  else process.env.GOOGLE_PLACES_API_KEY = originalKey;
  if (originalPlaceId === undefined) delete process.env.GOOGLE_PLACE_ID;
  else process.env.GOOGLE_PLACE_ID = originalPlaceId;
});

function configured() {
  process.env.GOOGLE_PLACES_API_KEY = 'test-key';
  delete process.env.GOOGLE_PLACE_ID;
}

test('Google provider normalizes authentic reviews and uses a minimal no-store field mask', async () => {
  configured();
  let request: RequestInfo | URL | undefined;
  let options: RequestInit | undefined;
  globalThis.fetch = async (input, init) => {
    request = input;
    options = init;
    return new Response(JSON.stringify({
      rating: 4.8,
      userRatingCount: 23,
      googleMapsLinks: { reviewsUri: 'https://maps.google.com/reviews', writeAReviewUri: 'https://maps.google.com/write' },
      reviews: [
        { name: 'places/ChIJexample/reviews/one', rating: 5, publishTime: '2026-01-02T00:00:00Z', text: { text: 'Excellent service.' }, authorAttribution: { displayName: 'A Customer', photoUri: 'https://lh3.googleusercontent.com/avatar' }, googleMapsUri: 'https://maps.google.com/review-one' },
        { name: 'places/ChIJexample/reviews/two', rating: 4, text: { text: 'Helpful team.' }, authorAttribution: { displayName: 'Another Customer' }, googleMapsUri: 'https://maps.google.com/review-two' },
      ],
    }), { status: 200 });
  };
  const result = await googleReviewProvider.fetchReviews(source);
  assert.equal(result.status, 'ok');
  assert.equal(result.rating?.value, 4.8);
  assert.equal(result.reviewCount, 23);
  assert.deepEqual(result.reviews.map((review) => review.id), ['places/ChIJexample/reviews/one', 'places/ChIJexample/reviews/two']);
  assert.equal(result.reviews[0].authorAvatarUrl, 'https://lh3.googleusercontent.com/avatar');
  assert.equal(result.reviews[0].sourceUrl, 'https://maps.google.com/review-one');
  assert.equal(result.readAllUrl, 'https://maps.google.com/reviews');
  assert.equal(result.leaveReviewUrl, 'https://maps.google.com/write');
  assert.match(String(request), /places%2FChIJexample|places\/ChIJexample/);
  assert.equal(options?.cache, 'no-store');
  assert.match(String(options?.headers && new Headers(options.headers).get('X-Goog-FieldMask')), /reviews/);
  assert.doesNotMatch(String(options?.headers && new Headers(options.headers).get('X-Goog-FieldMask')), /reviewSummary/);
});

test('Google provider handles empty reviews without inventing content', async () => {
  configured();
  globalThis.fetch = async () => new Response(JSON.stringify({ rating: 5, userRatingCount: 0, reviews: [] }), { status: 200 });
  const result = await googleReviewProvider.fetchReviews(source);
  assert.equal(result.status, 'ok');
  assert.deepEqual(result.reviews, []);
  assert.equal(result.reviewCount, 0);
});

test('Google provider reports missing configuration, credentials, quota, and outages safely', async () => {
  delete process.env.GOOGLE_PLACES_API_KEY;
  const missing = await googleReviewProvider.fetchReviews(source);
  assert.equal(missing.status, 'unconfigured');

  configured();
  for (const status of [401, 403, 429, 503]) {
    globalThis.fetch = async () => new Response('', { status });
    const result = await googleReviewProvider.fetchReviews(source);
    assert.equal(result.status, 'error');
    assert.doesNotMatch(result.message || '', /key|secret|token/i);
  }
  globalThis.fetch = async () => { throw new Error('network down'); };
  const outage = await googleReviewProvider.fetchReviews(source);
  assert.equal(outage.status, 'error');
  assert.equal(outage.message, 'Google Places is temporarily unavailable.');
});

test('future providers remain link-only until official access is implemented', async () => {
  const result = await getReviewProvider('yelp').fetchReviews({ provider: 'yelp', profileUrl: 'https://www.yelp.com/biz/example', externalId: '', enabled: true, displayOrder: 1 });
  assert.equal(result.status, 'unsupported');
  assert.deepEqual(result.reviews, []);
  assert.equal(result.readAllUrl, 'https://www.yelp.com/biz/example');
});
