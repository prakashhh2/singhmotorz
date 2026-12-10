import type { PublishedReview } from './types';
import type { ReviewRecord } from './import';

export const reviewSelect = 'id, author_name, rating, review_text, review_date, source, source_url, external_review_id, is_published, is_featured, created_at, updated_at';

export function mapPublishedReview(row: Record<string, unknown>): PublishedReview | null {
  const rating = Number(row.rating);
  if (typeof row.id !== 'string' || typeof row.author_name !== 'string' || !Number.isFinite(rating) || typeof row.review_date !== 'string') return null;
  const source = typeof row.source === 'string' ? row.source as PublishedReview['source'] : 'other';
  const sourceLabels: Record<PublishedReview['source'], string> = { google: 'Google', facebook: 'Facebook', yelp: 'Yelp', dealerrater: 'DealerRater', manual: 'Singh Motors', other: 'Customer review' };
  const sourceUrl = typeof row.source_url === 'string' && row.source_url ? row.source_url : undefined;
  return {
    id: row.id,
    authorName: row.author_name,
    rating: { value: rating, scale: 5, format: 'stars', displayValue: rating.toFixed(1) },
    text: typeof row.review_text === 'string' ? row.review_text : '',
    publishedAt: row.review_date,
    source,
    ...(sourceUrl ? { sourceUrl } : {}),
    attribution: { label: sourceLabels[source] || 'Customer review', ...(sourceUrl ? { url: sourceUrl } : {}) },
    isFeatured: row.is_featured === true,
  };
}

export async function insertReviewRecords(client: { from: (table: string) => any }, records: ReviewRecord[]) {
  const imported: Record<string, unknown>[] = [];
  let skipped = 0;
  for (const record of records) {
    const result = await client.from('reviews').insert(record).select(reviewSelect).single();
    if (result.error?.code === '23505') { skipped += 1; continue; }
    if (result.error) throw result.error;
    if (result.data) imported.push(result.data as Record<string, unknown>);
  }
  return { imported, skipped };
}
