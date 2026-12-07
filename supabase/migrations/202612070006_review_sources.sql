-- Provider configuration only. Review content and ratings are fetched live from
-- approved providers and are intentionally not persisted in Supabase.
create table if not exists public.review_sources (
  id uuid primary key default gen_random_uuid(),
  provider text not null unique check (provider in ('google', 'facebook', 'yelp', 'dealerrater')),
  profile_url text not null default '',
  external_id text not null default '',
  enabled boolean not null default false,
  display_order integer not null default 0 check (display_order between 0 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.review_sources enable row level security;
revoke all on public.review_sources from anon, authenticated;

drop policy if exists "staff manage review sources" on public.review_sources;
create policy "staff manage review sources" on public.review_sources for all using (public.is_staff()) with check (public.is_staff());

drop trigger if exists review_sources_touch_updated_at on public.review_sources;
create trigger review_sources_touch_updated_at before update on public.review_sources for each row execute function public.touch_dealership_updated_at();
