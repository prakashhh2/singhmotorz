-- Keep base inventory/photo tables server-only. Public pages use projections.
revoke all on public.vehicles from anon, authenticated;
revoke all on public.vehicle_photos from anon, authenticated;

create or replace view public.published_vehicle_photos as
select p.vehicle_id, p.public_url, p.sort_order
from public.vehicle_photos p
join public.vehicles v on v.id = p.vehicle_id
where v.status in ('Available', 'Pending');

grant select on public.published_vehicles to anon, authenticated;
grant select on public.published_vehicle_photos to anon, authenticated;
grant select on public.public_dealership_settings to anon, authenticated;
grant select on public.active_vehicle_deals to anon, authenticated;
