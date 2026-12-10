import type { ReviewRecordSource } from './types';

export type ReviewRecord = {
  author_name: string;
  rating: number;
  review_text: string;
  review_date: string;
  source: ReviewRecordSource;
  source_url: string;
  external_review_id: string | null;
  is_published: boolean;
  is_featured: boolean;
};

const sources = new Set<ReviewRecordSource>(['google', 'facebook', 'yelp', 'dealerrater', 'manual', 'other']);
const fields = ['author_name', 'rating', 'review_text', 'review_date', 'source', 'source_url', 'external_review_id', 'is_published', 'is_featured'];

export class ReviewValidationError extends Error {}

function text(value: unknown) { return typeof value === 'string' ? value.trim() : ''; }

function boolean(value: unknown, fallback: boolean) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string' && ['true', '1', 'yes', 'on'].includes(value.trim().toLowerCase())) return true;
  if (typeof value === 'string' && ['false', '0', 'no', 'off'].includes(value.trim().toLowerCase())) return false;
  throw new ReviewValidationError('Published and featured values must be true or false.');
}

function date(value: unknown) {
  const raw = text(value);
  if (!raw || Number.isNaN(Date.parse(raw))) throw new ReviewValidationError('Each review needs a valid review date.');
  const parsed = new Date(raw.length === 10 ? `${raw}T00:00:00Z` : raw);
  return parsed.toISOString().slice(0, 10);
}

export function normalizeReview(input: Record<string, unknown>, defaults: { publish?: boolean } = {}): ReviewRecord {
  const authorName = text(input.author_name ?? input.authorName);
  const reviewText = typeof (input.review_text ?? input.reviewText) === 'string' ? String(input.review_text ?? input.reviewText) : '';
  const rating = Number(input.rating);
  const source = text(input.source).toLowerCase() as ReviewRecordSource;
  const sourceUrl = text(input.source_url ?? input.sourceUrl);
  const externalReviewId = text(input.external_review_id ?? input.externalReviewId) || null;
  if (authorName.length < 1 || authorName.length > 120) throw new ReviewValidationError('Author name must be between 1 and 120 characters.');
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) throw new ReviewValidationError('Rating must be between 1 and 5.');
  if (reviewText.length > 5000) throw new ReviewValidationError('Review text must be 5,000 characters or fewer.');
  if (!sources.has(source)) throw new ReviewValidationError('Review source is invalid.');
  if (sourceUrl) {
    try { if (new URL(sourceUrl).protocol !== 'https:') throw new Error(); } catch { throw new ReviewValidationError('Review source URLs must use HTTPS.'); }
  }
  if (externalReviewId && externalReviewId.length > 256) throw new ReviewValidationError('External review IDs must be 256 characters or fewer.');
  return {
    author_name: authorName,
    rating: Math.round(rating * 10) / 10,
    review_text: reviewText,
    review_date: date(input.review_date ?? input.reviewDate),
    source,
    source_url: sourceUrl,
    external_review_id: externalReviewId,
    is_published: boolean(input.is_published ?? input.isPublished, defaults.publish ?? false),
    is_featured: boolean(input.is_featured ?? input.isFeatured, false),
  };
}

export function parseReviewJson(value: unknown) {
  const rows = Array.isArray(value) ? value : value && typeof value === 'object' && Array.isArray((value as { reviews?: unknown }).reviews) ? (value as { reviews: unknown[] }).reviews : null;
  if (!rows || rows.length === 0 || rows.length > 500) throw new ReviewValidationError('Import a JSON array with between 1 and 500 reviews.');
  return rows.map((row, index) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw new ReviewValidationError(`Review ${index + 1} is not an object.`);
    try { return normalizeReview(row as Record<string, unknown>); } catch (error) { throw new ReviewValidationError(`Review ${index + 1}: ${error instanceof Error ? error.message : 'invalid data'}`); }
  });
}

function csvRows(value: string) {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (character === '"' && quoted && value[index + 1] === '"') { cell += '"'; index += 1; continue; }
    if (character === '"') { quoted = !quoted; continue; }
    if (character === ',' && !quoted) { row.push(cell); cell = ''; continue; }
    if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && value[index + 1] === '\n') index += 1;
      row.push(cell); cell = '';
      if (row.some((item) => item.trim())) rows.push(row);
      row = [];
      continue;
    }
    cell += character;
  }
  row.push(cell);
  if (row.some((item) => item.trim())) rows.push(row);
  return rows;
}

export function parseReviewCsv(value: string) {
  const rows = csvRows(value);
  if (rows.length < 2 || rows.length > 501) throw new ReviewValidationError('Import a CSV with a header and between 1 and 500 reviews.');
  const headers = rows[0].map((header) => header.trim().toLowerCase().replace(/[ -]/g, '_'));
  const missing = fields.filter((field) => !headers.includes(field) && !(['source_url', 'external_review_id', 'is_published', 'is_featured'].includes(field)));
  if (missing.length) throw new ReviewValidationError(`CSV is missing required columns: ${missing.join(', ')}.`);
  return rows.slice(1).map((values, index) => {
    const row = Object.fromEntries(headers.map((header, headerIndex) => [header, values[headerIndex] ?? '']));
    try { return normalizeReview(row); } catch (error) { throw new ReviewValidationError(`Row ${index + 2}: ${error instanceof Error ? error.message : 'invalid data'}`); }
  });
}

export function importColumns() { return fields.join(','); }
