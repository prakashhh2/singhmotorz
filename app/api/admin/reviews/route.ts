import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getStaffContext } from '@/lib/api-auth';
import { apiFailure } from '@/lib/api-errors';
import { insertReviewRecords, reviewSelect } from '@/lib/reviews/repository';
import { normalizeReview, parseReviewCsv, parseReviewJson, ReviewValidationError } from '@/lib/reviews/import';
import { isTrustedMutationOrigin } from '@/lib/security';

export const runtime = 'nodejs';

function validationFailure(error: unknown) {
  if (!(error instanceof ReviewValidationError)) return null;
  const validationMessage = error.message;
  return NextResponse.json({ error: validationMessage }, { status: 400 });
}

export async function GET(request: Request) {
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  try {
    const params = new URL(request.url).searchParams;
    const search = (params.get('search') || '').replace(/[^a-zA-Z0-9 _-]/g, '').trim().slice(0, 100);
    const rating = params.get('rating');
    const source = params.get('source');
    let query = context.supabase.from('reviews').select(reviewSelect).order('review_date', { ascending: false }).limit(500);
    if (search) query = query.or(`author_name.ilike.%${search}%,review_text.ilike.%${search}%`);
    if (rating && /^[1-5](?:\.\d)?$/.test(rating)) query = query.eq('rating', Number(rating));
    if (source && /^[a-z]+$/.test(source)) query = query.eq('source', source);
    const { data, error } = await query;
    if (error) return apiFailure('Admin review list failed', error);
    return NextResponse.json(data || []);
  } catch (error) { return apiFailure('Admin review list failed', error); }
}

export async function POST(request: Request) {
  if (!isTrustedMutationOrigin(request)) return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const context = await getStaffContext(request);
  if (!context) return NextResponse.json({ error: 'Staff authentication required.' }, { status: 401 });
  try {
    const contentType = request.headers.get('content-type') || '';
    let records;
    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      const file = form.get('file');
      if (!(file instanceof File) || file.size === 0) throw new ReviewValidationError('Choose a JSON or CSV review file.');
      if (file.size > 5 * 1024 * 1024) throw new ReviewValidationError('Review imports must be 5 MB or smaller.');
      const contents = await file.text();
      const filename = file.name.toLowerCase();
      if (!filename.endsWith('.csv') && !filename.endsWith('.json')) throw new ReviewValidationError('Review files must use the .json or .csv extension.');
      records = filename.endsWith('.csv') ? parseReviewCsv(contents) : parseReviewJson(JSON.parse(contents));
    } else {
      const body = await request.json() as Record<string, unknown>;
      records = Array.isArray(body.reviews) ? parseReviewJson(body.reviews) : [normalizeReview(body, { publish: body.is_published === true || body.isPublished === true })];
    }
    const result = await insertReviewRecords(context.supabase, records);
    revalidatePath('/', 'page');
    return NextResponse.json({ imported: result.imported.length, skipped: result.skipped, reviews: result.imported }, { status: 201 });
  } catch (error) {
    const validation = validationFailure(error);
    if (validation) return validation;
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'The review file contains invalid JSON.' }, { status: 400 });
    return apiFailure('Admin review import failed', error, 400);
  }
}
