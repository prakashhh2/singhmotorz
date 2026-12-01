-- Development-only fixtures. Every vehicle and inquiry is identified by a DEMO key.
begin;

create temporary table demo_vehicles (
  stock_number text primary key,
  slug text not null,
  year integer not null,
  make text not null,
  model text not null,
  trim text not null,
  price numeric(12,2) not null,
  mileage integer not null,
  body_style text not null,
  status text not null,
  vin text not null,
  color text not null,
  engine text not null,
  transmission text not null,
  drivetrain text not null,
  fuel_type text not null,
  mpg_city integer,
  mpg_highway integer,
  description text not null,
  features jsonb not null,
  down_payment numeric(12,2),
  featured boolean not null,
  cover_image_url text not null,
  image_path text not null
) on commit drop;

insert into demo_vehicles values
('DEMO-001', '2021-ford-f-150-xlt-demo-001', 2021, 'Ford', 'F-150', 'XLT', 28995, 48210, 'Truck', 'Available', 'DEMO-VIN-001', 'Oxford White', '2.7L EcoBoost V6', '10-speed automatic', '4WD', 'Gasoline', 19, 22, 'Demo listing for a practical full-size pickup with a strong work-ready configuration.', '["Apple CarPlay", "Backup camera", "Tow package"]', 4995, true, 'https://images.unsplash.com/photo-1551830820-330a71b99659?auto=format&fit=crop&w=1200&q=85', 'demo/DEMO-001.jpg'),
('DEMO-002', '2022-toyota-camry-se-demo-002', 2022, 'Toyota', 'Camry', 'SE', 22495, 36120, 'Sedan', 'Available', 'DEMO-VIN-002', 'Celestial Silver', '2.5L 4-cylinder', '8-speed automatic', 'FWD', 'Gasoline', 28, 39, 'Demo listing for a comfortable midsize sedan with efficient daily-driving manners.', '["Adaptive cruise control", "Lane departure alert", "Apple CarPlay"]', null, true, 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1200&q=85', 'demo/DEMO-002.jpg'),
('DEMO-003', '2021-honda-accord-sport-demo-003', 2021, 'Honda', 'Accord', 'Sport', 23995, 41880, 'Sedan', 'Available', 'DEMO-VIN-003', 'Platinum White', '1.5L turbo 4-cylinder', 'CVT', 'FWD', 'Gasoline', 29, 35, 'Demo listing for a sporty, well-equipped sedan with clean history placeholder data.', '["Blind spot monitor", "Heated front seats", "Android Auto"]', 3995, false, 'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=1200&q=85', 'demo/DEMO-003.jpg'),
('DEMO-004', '2020-chevrolet-silverado-1500-demo-004', 2020, 'Chevrolet', 'Silverado 1500', 'LT', 29995, 65740, 'Truck', 'Pending', 'DEMO-VIN-004', 'Summit White', '5.3L V8', '6-speed automatic', '4WD', 'Gasoline', 16, 21, 'Demo listing representing a pending full-size truck for testing availability states.', '["Trailering package", "Remote start", "Bluetooth"]', null, false, 'https://images.unsplash.com/photo-1551830820-330a71b99659?auto=format&fit=crop&w=1200&q=85', 'demo/DEMO-004.jpg'),
('DEMO-005', '2022-nissan-altima-sv-demo-005', 2022, 'Nissan', 'Altima', 'SV', 19995, 29760, 'Sedan', 'Available', 'DEMO-VIN-005', 'Gun Metallic', '2.5L 4-cylinder', 'CVT', 'FWD', 'Gasoline', 27, 37, 'Demo listing for an economical sedan with modern driver-assistance features.', '["Forward collision warning", "Apple CarPlay", "Rear parking sensors"]', null, false, 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1200&q=85', 'demo/DEMO-005.jpg'),
('DEMO-006', '2021-jeep-grand-cherokee-demo-006', 2021, 'Jeep', 'Grand Cherokee', 'Laredo', 25995, 52110, 'SUV', 'Available', 'DEMO-VIN-006', 'Diamond Black', '3.6L V6', '8-speed automatic', '4WD', 'Gasoline', 18, 25, 'Demo listing for a capable midsize SUV with four-wheel-drive utility.', '["4WD", "Backup camera", "Uconnect infotainment"]', 4995, true, 'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1200&q=85', 'demo/DEMO-006.jpg'),
('DEMO-007', '2020-dodge-charger-sxt-demo-007', 2020, 'Dodge', 'Charger', 'SXT', 23495, 60320, 'Sedan', 'Sold', 'DEMO-VIN-007', 'Pitch Black', '3.6L V6', '8-speed automatic', 'AWD', 'Gasoline', 18, 27, 'Demo sold listing for testing sold inventory and historical detail pages.', '["All-wheel drive", "Remote start", "Dual-zone climate control"]', null, false, 'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?auto=format&fit=crop&w=1200&q=85', 'demo/DEMO-007.jpg'),
('DEMO-008', '2023-hyundai-elantra-sel-demo-008', 2023, 'Hyundai', 'Elantra', 'SEL', 20995, 18450, 'Sedan', 'Available', 'DEMO-VIN-008', 'Fluid Metal', '2.0L 4-cylinder', 'CVT', 'FWD', 'Gasoline', 30, 40, 'Demo listing for a low-mileage compact sedan focused on efficiency and technology.', '["Lane keeping assist", "Wireless Apple CarPlay", "Rearview camera"]', null, true, 'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=1200&q=85', 'demo/DEMO-008.jpg'),
('DEMO-009', '2021-gmc-sierra-1500-demo-009', 2021, 'GMC', 'Sierra 1500', 'SLE', 32995, 44780, 'Truck', 'Pending', 'DEMO-VIN-009', 'Onyx Black', '5.3L V8', '10-speed automatic', '4WD', 'Gasoline', 16, 21, 'Demo listing for a premium-leaning truck used to test pending inventory workflows.', '["MultiPro tailgate", "Tow package", "Apple CarPlay"]', null, false, 'https://images.unsplash.com/photo-1551830820-330a71b99659?auto=format&fit=crop&w=1200&q=85', 'demo/DEMO-009.jpg'),
('DEMO-010', '2022-toyota-rav4-xle-demo-010', 2022, 'Toyota', 'RAV4', 'XLE', 26495, 33510, 'SUV', 'Available', 'DEMO-VIN-010', 'Blueprint', '2.5L 4-cylinder', '8-speed automatic', 'AWD', 'Gasoline', 27, 33, 'Demo listing for a versatile compact SUV with all-weather capability.', '["All-wheel drive", "Power liftgate", "Heated front seats"]', 4995, true, 'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=1200&q=85', 'demo/DEMO-010.jpg');

delete from public.inquiries where demo_key like 'DEMO-LEAD-%';
delete from public.vehicle_photos where vehicle_id in (select id from public.vehicles where stock_number like 'DEMO-%' and stock_number not in (select stock_number from demo_vehicles));
delete from public.vehicles where stock_number like 'DEMO-%' and stock_number not in (select stock_number from demo_vehicles);

insert into public.vehicles as target (slug, year, make, model, trim, price, mileage, body_style, status, stock_number, vin, color, engine, transmission, drivetrain, fuel_type, mpg_city, mpg_highway, description, features, down_payment, featured, cover_image_url, created_at, updated_at)
select slug, year, make, model, trim, price, mileage, body_style, status, stock_number, vin, color, engine, transmission, drivetrain, fuel_type, mpg_city, mpg_highway, description, features, down_payment, featured, cover_image_url, now(), now()
from demo_vehicles
on conflict (stock_number) do update set
  slug = excluded.slug, year = excluded.year, make = excluded.make, model = excluded.model, trim = excluded.trim,
  price = excluded.price, mileage = excluded.mileage, body_style = excluded.body_style, status = excluded.status,
  vin = excluded.vin, color = excluded.color, engine = excluded.engine, transmission = excluded.transmission,
  drivetrain = excluded.drivetrain, fuel_type = excluded.fuel_type, mpg_city = excluded.mpg_city,
  mpg_highway = excluded.mpg_highway, description = excluded.description, features = excluded.features,
  down_payment = excluded.down_payment, featured = excluded.featured, cover_image_url = excluded.cover_image_url,
  updated_at = now(), sold_at = case when excluded.status = 'Sold' then coalesce(target.sold_at, now()) else null end;

delete from public.vehicle_photos where vehicle_id in (select id from public.vehicles where stock_number like 'DEMO-%');
insert into public.vehicle_photos (vehicle_id, storage_path, public_url, sort_order, is_cover)
select v.id, d.image_path, d.cover_image_url, 0, true
from demo_vehicles d join public.vehicles v on v.stock_number = d.stock_number;

insert into public.inquiries (name, email, phone, message, vehicle_id, status, demo_key)
select 'Demo Shopper ' || right(d.stock_number, 3), 'demo-' || lower(right(d.stock_number, 3)) || '@example.invalid', '000-000-0000', 'Demo inquiry for development testing only.', v.id, 'New', 'DEMO-LEAD-' || right(d.stock_number, 3)
from demo_vehicles d join public.vehicles v on v.stock_number = d.stock_number
where d.stock_number in ('DEMO-001', 'DEMO-003', 'DEMO-010')
on conflict (demo_key) do update set name = excluded.name, email = excluded.email, phone = excluded.phone, message = excluded.message, vehicle_id = excluded.vehicle_id, status = excluded.status;

commit;
