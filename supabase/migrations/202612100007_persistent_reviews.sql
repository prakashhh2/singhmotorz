-- Persistent, staff-managed review content. Provider integrations remain
-- available for connection checks, but public testimonials come from here.
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  author_name text not null check (char_length(trim(author_name)) between 1 and 120),
  rating numeric(2,1) not null check (rating >= 1 and rating <= 5),
  review_text text not null default '',
  review_date date not null,
  source text not null check (source in ('google', 'facebook', 'yelp', 'dealerrater', 'manual', 'other')),
  source_url text not null default '' check (source_url = '' or source_url like 'https://%'),
  external_review_id text,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reviews_public_listing_idx on public.reviews(is_published, is_featured desc, review_date desc);
create index if not exists reviews_source_rating_idx on public.reviews(source, rating);
create unique index if not exists reviews_external_id_idx on public.reviews(source, external_review_id)
  where external_review_id is not null and external_review_id <> '';
create unique index if not exists reviews_content_duplicate_idx on public.reviews(
  lower(trim(author_name)), review_date, md5(review_text)
);

alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;

drop policy if exists "staff manage reviews" on public.reviews;
create policy "staff manage reviews" on public.reviews
  for all using (public.is_staff()) with check (public.is_staff());

drop trigger if exists reviews_touch_updated_at on public.reviews;
create trigger reviews_touch_updated_at before update on public.reviews
  for each row execute function public.touch_dealership_updated_at();

create or replace view public.published_reviews as
select id, author_name, rating, review_text, review_date, source, source_url,
  is_featured
from public.reviews
where is_published = true;

grant select on public.published_reviews to anon, authenticated;

alter table public.dealership_settings
  add column if not exists google_reviews_url text not null default '';

drop view if exists public.public_dealership_settings;
create view public.public_dealership_settings as
select id, name, phone, email, address, business_hours, facebook_url,
  instagram_url, maps_url, google_reviews_url, description, timezone,
  appointment_capacity
from public.dealership_settings;

grant select on public.public_dealership_settings to anon, authenticated;

