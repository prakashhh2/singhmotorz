-- Dealership management upgrade. This migration is additive and preserves
-- existing vehicles, inquiries, staff identities, and Better Auth sessions.

alter table public.vehicles drop constraint if exists vehicles_status_check;
alter table public.vehicles add constraint vehicles_status_check check (status in ('Draft', 'Available', 'Pending', 'Sold', 'Hidden'));

create table if not exists public.vehicle_deals (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  title text not null,
  description text not null default '',
  original_price numeric(12,2) not null check (original_price >= 0),
  discounted_price numeric(12,2) not null check (discounted_price >= 0 and discounted_price < original_price),
  starts_at timestamptz not null,
  expires_at timestamptz not null,
  featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicle_deals_date_check check (expires_at > starts_at)
);

create index if not exists vehicle_deals_vehicle_idx on public.vehicle_deals(vehicle_id);
create index if not exists vehicle_deals_active_dates_idx on public.vehicle_deals(active, starts_at, expires_at);

create table if not exists public.dealership_settings (
  id boolean primary key default true check (id),
  name text not null default 'Singh Motors',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  business_hours jsonb not null default '[]'::jsonb,
  facebook_url text not null default '',
  instagram_url text not null default '',
  maps_url text not null default '',
  appointment_notification_email text not null default '',
  description text not null default '',
  timezone text not null default 'America/Chicago',
  appointment_capacity integer not null default 1 check (appointment_capacity between 1 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.dealership_settings (id, name, phone, email, address, business_hours, facebook_url, maps_url, description)
values (
  true,
  'Singh Motors',
  coalesce(nullif(current_setting('app.dealership_phone', true), ''), ''),
  coalesce(nullif(current_setting('app.dealership_email', true), ''), ''),
  coalesce(nullif(current_setting('app.dealership_address', true), ''), ''),
  '[]'::jsonb,
  '',
  '',
  'Quality vehicles. Clear answers.'
)
on conflict (id) do nothing;

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  appointment_type text not null check (appointment_type in ('Test drive', 'Vehicle inquiry', 'Dealership visit', 'General consultation')),
  preferred_date date not null,
  preferred_time time not null,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  message text not null default '',
  status text not null default 'Pending' check (status in ('Pending', 'Confirmed', 'Rescheduled', 'Cancelled', 'Completed', 'No-show')),
  staff_notes text not null default '',
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists appointments_date_status_idx on public.appointments(preferred_date, preferred_time, status);
create index if not exists appointments_customer_search_idx on public.appointments(lower(customer_email), lower(customer_name));

create table if not exists public.email_notifications (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments(id) on delete cascade,
  notification_type text not null check (notification_type in ('owner_new', 'customer_received', 'customer_confirmed', 'customer_rescheduled', 'customer_cancelled')),
  status text not null default 'Pending' check (status in ('Pending', 'Sent', 'Failed')),
  attempts integer not null default 0,
  idempotency_key text not null unique,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.public_rate_limits (
  key text primary key,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.vehicle_deals enable row level security;
alter table public.dealership_settings enable row level security;
alter table public.appointments enable row level security;
alter table public.email_notifications enable row level security;
alter table public.public_rate_limits enable row level security;

drop policy if exists "staff manage vehicle deals" on public.vehicle_deals;
create policy "staff manage vehicle deals" on public.vehicle_deals for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "staff manage dealership settings" on public.dealership_settings;
create policy "staff manage dealership settings" on public.dealership_settings for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "staff manage appointments" on public.appointments;
create policy "staff manage appointments" on public.appointments for all using (public.is_staff()) with check (public.is_staff());
drop policy if exists "staff manage email notifications" on public.email_notifications;
create policy "staff manage email notifications" on public.email_notifications for all using (public.is_staff()) with check (public.is_staff());

-- Public projections deliberately omit VIN, internal ownership, and the
-- private notification address. Public pages query these views instead of
-- the base tables.
create or replace view public.published_vehicles as
select id, slug, year, make, model, trim, price, mileage, body_style, status,
  stock_number, color, engine, transmission, drivetrain, fuel_type, mpg_city,
  mpg_highway, description, features, down_payment, featured, cover_image_url,
  created_at, updated_at
from public.vehicles
where status in ('Available', 'Pending');

create or replace view public.public_dealership_settings as
select id, name, phone, email, address, business_hours, facebook_url,
  instagram_url, maps_url, description, timezone, appointment_capacity
from public.dealership_settings;

create or replace view public.active_vehicle_deals as
select d.id, d.vehicle_id, d.title, d.description, d.original_price,
  d.discounted_price, d.starts_at, d.expires_at, d.featured, d.active
from public.vehicle_deals d
join public.vehicles v on v.id = d.vehicle_id
where d.active = true
  and now() >= d.starts_at
  and now() < d.expires_at
  and v.status in ('Available', 'Pending');

revoke all on public.vehicles from anon, authenticated;
grant select (id, slug, year, make, model, trim, price, mileage, body_style, status,
  stock_number, color, engine, transmission, drivetrain, fuel_type, mpg_city,
  mpg_highway, description, features, down_payment, featured, cover_image_url,
  created_at, updated_at) on public.vehicles to anon, authenticated;
grant select on public.published_vehicles to anon, authenticated;
grant select on public.public_dealership_settings to anon, authenticated;
grant select on public.active_vehicle_deals to anon, authenticated;

-- REST access to private operational tables is staff/server-only.
revoke all on public.appointments, public.email_notifications, public.public_rate_limits from anon, authenticated;

create or replace function public.consume_public_rate_limit(p_key text, p_window_seconds integer, p_limit integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare current_count integer;
begin
  insert into public.public_rate_limits(key, window_started_at, request_count, updated_at)
  values (p_key, now(), 1, now())
  on conflict (key) do update set
    window_started_at = case when now() - public.public_rate_limits.window_started_at >= make_interval(secs => p_window_seconds) then now() else public.public_rate_limits.window_started_at end,
    request_count = case when now() - public.public_rate_limits.window_started_at >= make_interval(secs => p_window_seconds) then 1 else public.public_rate_limits.request_count + 1 end,
    updated_at = now();
  select request_count into current_count from public.public_rate_limits where key = p_key;
  return current_count <= p_limit;
end; $$;
revoke all on function public.consume_public_rate_limit(text, integer, integer) from public;
grant execute on function public.consume_public_rate_limit(text, integer, integer) to service_role;

create or replace function public.touch_dealership_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists vehicle_deals_touch_updated_at on public.vehicle_deals;
create trigger vehicle_deals_touch_updated_at before update on public.vehicle_deals for each row execute function public.touch_dealership_updated_at();
drop trigger if exists dealership_settings_touch_updated_at on public.dealership_settings;
create trigger dealership_settings_touch_updated_at before update on public.dealership_settings for each row execute function public.touch_dealership_updated_at();
drop trigger if exists appointments_touch_updated_at on public.appointments;
create trigger appointments_touch_updated_at before update on public.appointments for each row execute function public.touch_dealership_updated_at();
