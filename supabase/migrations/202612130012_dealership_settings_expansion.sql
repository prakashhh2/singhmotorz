-- Additive dealership profile expansion. Existing verified settings are preserved.
alter table public.dealership_settings
  add column if not exists category text not null default 'Used Car Dealership',
  add column if not exists fax text not null default '',
  add column if not exists street_address text not null default '',
  add column if not exists city text not null default '',
  add column if not exists state text not null default '',
  add column if not exists zip_code text not null default '',
  add column if not exists country text not null default 'United States',
  add column if not exists website_url text not null default '',
  add column if not exists messenger_url text not null default '',
  add column if not exists tiktok_url text not null default '',
  add column if not exists youtube_url text not null default '',
  add column if not exists whatsapp_url text not null default '',
  add column if not exists google_place_id text not null default '',
  add column if not exists directions_url text not null default '',
  add column if not exists google_write_review_url text not null default '',
  add column if not exists services jsonb not null default '[]'::jsonb,
  add column if not exists financing_info text not null default '',
  add column if not exists warranty_info text not null default '',
  add column if not exists seo_title text not null default '',
  add column if not exists seo_description text not null default '',
  add column if not exists social_image_url text not null default '';

update public.dealership_settings
set
  category = case when nullif(trim(category), '') is null then 'Used Car Dealership' else category end,
  phone = case when nullif(trim(phone), '') is null then '(985) 606-2551' else phone end,
  email = case when nullif(trim(email), '') is null then 'singhmotors101@gmail.com' else email end,
  fax = case when nullif(trim(fax), '') is null then '(985) 606-0737' else fax end,
  street_address = case when nullif(trim(street_address), '') is null then '51299 Highway 51 S' else street_address end,
  city = case when nullif(trim(city), '') is null then 'Tickfaw' else city end,
  state = case when nullif(trim(state), '') is null then 'Louisiana' else state end,
  zip_code = case when nullif(trim(zip_code), '') is null then '70466' else zip_code end,
  country = case when nullif(trim(country), '') is null then 'United States' else country end,
  address = case when nullif(trim(address), '') is null then '51299 Highway 51 S, Tickfaw, LA 70466' else address end,
  website_url = case when nullif(trim(website_url), '') is null then 'https://www.singhmotor.com' else website_url end,
  maps_url = case when nullif(trim(maps_url), '') is null then 'https://www.google.com/maps/search/?api=1&query=Singh+Motors+Tickfaw&query_place_id=ChIJATkmdA8ZJ4YRMbqMM5xjTok' else maps_url end,
  directions_url = case when nullif(trim(directions_url), '') is null then 'https://www.google.com/maps/dir/?api=1&destination=51299+Highway+51+S+Tickfaw+LA+70466' else directions_url end,
  google_reviews_url = case when nullif(trim(google_reviews_url), '') is null then 'https://search.google.com/local/reviews?placeid=ChIJATkmdA8ZJ4YRMbqMM5xjTok' else google_reviews_url end,
  google_write_review_url = case when nullif(trim(google_write_review_url), '') is null then 'https://search.google.com/local/writereview?placeid=ChIJATkmdA8ZJ4YRMbqMM5xjTok' else google_write_review_url end,
  google_place_id = case when nullif(trim(google_place_id), '') is null then 'ChIJATkmdA8ZJ4YRMbqMM5xjTok' else google_place_id end,
  business_hours = case when business_hours = '[]'::jsonb then '[{"day":"Monday","open":"09:00","close":"16:00"},{"day":"Tuesday","open":"09:00","close":"16:00"},{"day":"Wednesday","open":"09:00","close":"16:00"},{"day":"Thursday","open":"09:00","close":"16:00"},{"day":"Friday","open":"09:00","close":"17:00"},{"day":"Saturday","open":"09:00","close":"13:00"},{"day":"Sunday","open":"","close":"","closed":true}]'::jsonb else business_hours end,
  description = case when nullif(trim(description), '') is null then 'Locally owned Singh Motors helps drivers in Tickfaw, Tangipahoa Parish, and surrounding Louisiana communities find a straightforward used-vehicle experience.' else description end,
  financing_info = case when nullif(trim(financing_info), '') is null then 'Buy Here, Pay Here and other financing options may be available. Contact Singh Motors to discuss your situation. No credit inquiry is performed by the website financing form.' else financing_info end,
  warranty_info = case when nullif(trim(warranty_info), '') is null then 'Extended warranty options may be available; ask the dealership for current coverage and terms.' else warranty_info end,
  services = case when services = '[]'::jsonb then '["Used cars, SUVs, pickup trucks, and third-row vehicles","Buy Here, Pay Here financing","On-site mechanics","Extended warranty options"]'::jsonb else services end,
  seo_title = case when nullif(trim(seo_title), '') is null then 'Singh Motors | Used Cars in Tickfaw, Louisiana' else seo_title end,
  seo_description = case when nullif(trim(seo_description), '') is null then 'Shop used cars, SUVs, and trucks at Singh Motors in Tickfaw, Louisiana. Explore current inventory, financing options, and clear next steps.' else seo_description end
where id = true;

drop view if exists public.public_dealership_settings;
create view public.public_dealership_settings as
select id, name, category, phone, email, address, street_address, city, state, zip_code,
  country, fax, business_hours, facebook_url, messenger_url, instagram_url, tiktok_url,
  youtube_url, whatsapp_url, maps_url, directions_url, website_url, google_place_id,
  google_reviews_url, google_write_review_url, description, services, financing_info,
  warranty_info, seo_title, seo_description, social_image_url, timezone, appointment_capacity
from public.dealership_settings;

grant select on public.public_dealership_settings to anon, authenticated;
