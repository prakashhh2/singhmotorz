-- Better Auth user ids are text values and are not rows in Supabase auth.users.
alter table public.vehicles drop constraint if exists vehicles_created_by_fkey;
alter table public.vehicles alter column created_by type text using created_by::text;
update public.vehicles
set created_by = null
where created_by is not null
  and not exists (select 1 from public."user" where id = public.vehicles.created_by);
alter table public.vehicles
  add constraint vehicles_created_by_fkey foreign key (created_by) references public."user"(id) on delete set null;
