alter table public.inquiries alter column email drop not null;
alter table public.inquiries add column if not exists lead_source text not null default 'Website inquiry';
alter table public.inquiries add column if not exists financing_request_id uuid references public.financing_requests(id) on delete set null;
create unique index if not exists inquiries_financing_request_idx
  on public.inquiries(financing_request_id)
  where financing_request_id is not null;

alter table public.financing_requests add column if not exists idempotency_key text;
update public.financing_requests set idempotency_key = id::text where idempotency_key is null;
alter table public.financing_requests alter column idempotency_key set not null;
create unique index if not exists financing_requests_idempotency_key_idx
  on public.financing_requests(idempotency_key);

drop policy if exists "public can submit inquiries" on public.inquiries;
create policy "public can submit inquiries" on public.inquiries
  for insert with check (status = 'New' and demo_key is null and lead_source = 'Website inquiry');

create or replace function public.create_financing_request(
  p_full_name text,
  p_location text,
  p_phone text,
  p_vehicle_id uuid,
  p_consent_to_contact boolean,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  request_id uuid;
begin
  select id into request_id
  from public.financing_requests
  where idempotency_key = p_idempotency_key;

  if request_id is not null then
    return request_id;
  end if;

  insert into public.financing_requests (
    full_name, location, phone, vehicle_id, consent_to_contact, consented_at, idempotency_key
  ) values (
    p_full_name, p_location, p_phone, p_vehicle_id, p_consent_to_contact, now(), p_idempotency_key
  ) returning id into request_id;

  insert into public.inquiries (
    name, email, phone, message, vehicle_id, status, lead_source, financing_request_id
  ) values (
    p_full_name, null, p_phone, 'Financing pre-qualification request · Location: ' || p_location,
    p_vehicle_id, 'New', 'Financing', request_id
  );

  return request_id;
exception
  when unique_violation then
    select id into request_id
    from public.financing_requests
    where idempotency_key = p_idempotency_key;
    if request_id is not null then return request_id; end if;
    raise;
end;
$$;

revoke all on function public.create_financing_request(text, text, text, uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.create_financing_request(text, text, text, uuid, boolean, text) to service_role;
