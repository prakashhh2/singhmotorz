create table if not exists public.financing_requests (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  location text not null check (char_length(location) between 2 and 160),
  phone text not null check (char_length(phone) between 7 and 30),
  vehicle_id uuid references public.vehicles(id) on delete set null,
  consent_to_contact boolean not null default false check (consent_to_contact = true),
  consented_at timestamptz not null default now(),
  submitted_at timestamptz not null default now(),
  status text not null default 'New' check (status in ('New', 'Contacted', 'Under Review', 'Closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists financing_requests_status_created_idx
  on public.financing_requests(status, created_at desc);
create index if not exists financing_requests_vehicle_idx
  on public.financing_requests(vehicle_id);
create index if not exists financing_requests_customer_search_idx
  on public.financing_requests(lower(full_name), lower(location), phone);

alter table public.financing_requests enable row level security;
revoke all on public.financing_requests from anon, authenticated;

drop trigger if exists financing_requests_touch_updated_at on public.financing_requests;
create trigger financing_requests_touch_updated_at
  before update on public.financing_requests
  for each row execute function public.touch_dealership_updated_at();
