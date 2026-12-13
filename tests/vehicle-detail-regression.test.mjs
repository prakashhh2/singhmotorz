import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('public vehicle data uses an explicit allowlist and excludes VIN', () => {
  const source = read('lib/public-vehicles.ts');
  const mapper = read('lib/vehicle-mapper.ts');
  assert.match(source, /select\('id, slug, year, make, model, trim/);
  assert.doesNotMatch(source, /select\('\*'/);
  assert.match(source, /published_vehicle_photos/);
  assert.match(mapper, /includePrivate && row\.vin/);
  assert.doesNotMatch(read('components/VehicleDetail.tsx'), /vehicle\.vin/);
});

test('vehicle detail includes the full public experience without fabricated specs', () => {
  const detail = read('components/VehicleDetail.tsx');
  const page = read('app/inventory/[slug]/page.tsx');
  assert.match(detail, /VehicleGallery/);
  assert.match(detail, /vehicle-lightbox/);
  assert.match(detail, /ArrowLeft|ArrowRight/);
  assert.match(detail, /onTouchStart/);
  assert.match(detail, /Know your vehicle/);
  assert.match(detail, /vehicle-spec-panel/);
  assert.match(detail, /primarySpecs/);
  assert.match(detail, /additionalSpecs/);
  assert.doesNotMatch(detail, /verified details/i);
  assert.doesNotMatch(detail, /vehicle-spec-grid|vehicle-spec-card/);
  assert.match(detail, /vehicle\.engine/);
  assert.match(detail, /vehicle\.transmission/);
  assert.match(detail, /vehicle\.drivetrain/);
  assert.match(detail, /vehicle\.features/);
  assert.match(detail, /vehicle\.description/);
  assert.match(detail, /relatedVehicles/);
  assert.match(page, /score:/);
  assert.match(page, /slice\(0, 4\)/);
});

test('public photo projection does not expose base vehicle photo records', () => {
  const migration = read('supabase/migrations/202612120011_admin_public_surface_hardening.sql');
  assert.match(migration, /revoke all on public\.vehicle_photos from anon, authenticated/);
  assert.match(migration, /create or replace view public\.published_vehicle_photos/);
  assert.match(migration, /public_url, p\.sort_order/);
  assert.doesNotMatch(migration, /storage_path/);
});
