create table if not exists public.vehicle_upload_sessions (
  id uuid primary key default gen_random_uuid(),
  staff_user_id text not null references public."user"(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  storage_path text not null unique,
  content_type text not null check (content_type in ('image/webp', 'image/jpeg')),
  expected_size integer not null check (expected_size > 0 and expected_size <= 1048576),
  status text not null default 'Pending' check (status in ('Pending', 'Attached', 'Abandoned')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  attached_at timestamptz
);

create index if not exists vehicle_upload_sessions_staff_status_idx
  on public.vehicle_upload_sessions(staff_user_id, status, created_at desc);
create index if not exists vehicle_upload_sessions_expiry_idx
  on public.vehicle_upload_sessions(expires_at)
  where status = 'Pending';
create index if not exists vehicle_upload_sessions_vehicle_idx
  on public.vehicle_upload_sessions(vehicle_id, status, expires_at);

alter table public.vehicle_upload_sessions enable row level security;
revoke all on public.vehicle_upload_sessions from anon, authenticated;

update storage.buckets
set file_size_limit = 1048576,
    allowed_mime_types = array['image/webp', 'image/jpeg']::text[]
where id = 'vehicle-photos';
