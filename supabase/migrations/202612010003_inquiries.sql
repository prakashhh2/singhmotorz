create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null,
  message text not null,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  status text not null default 'New' check (status in ('New', 'Contacted', 'Closed')),
  demo_key text unique,
  created_at timestamptz not null default now()
);

create index if not exists inquiries_created_at_idx on public.inquiries(created_at desc);
create index if not exists inquiries_vehicle_id_idx on public.inquiries(vehicle_id);

alter table public.inquiries enable row level security;

drop policy if exists "public can submit inquiries" on public.inquiries;
create policy "public can submit inquiries" on public.inquiries for insert with check (status = 'New' and demo_key is null);
drop policy if exists "staff manage inquiries" on public.inquiries;
create policy "staff manage inquiries" on public.inquiries for all using (public.is_staff()) with check (public.is_staff());
