import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('public pages use route-specific canonicals while the root keeps metadataBase only', () => {
  const layout = read('app/layout.tsx');
  assert.match(layout, /metadataBase: new URL\(siteUrl\)/);
  assert.doesNotMatch(layout, /alternates: \{ canonical:/);
  for (const [file, pathValue] of [
    ['app/page.tsx', '/'],
    ['app/inventory/page.tsx', '/inventory'],
    ['app/about/page.tsx', '/about'],
    ['app/contact/page.tsx', '/contact'],
    ['app/appointments/page.tsx', '/appointments'],
    ['app/financing/page.tsx', '/financing'],
    ['app/privacy/page.tsx', '/privacy'],
    ['app/terms/page.tsx', '/terms'],
  ]) {
    assert.match(read(file), new RegExp(`canonical: ['"]${pathValue.replace('/', '\\/')}['"]`), file);
  }
});

test('vehicle pages generate database-backed metadata and structured data without VIN', () => {
  const page = read('app/inventory/[slug]/page.tsx');
  const seo = read('lib/seo.ts');
  assert.match(page, /generateMetadata/);
  assert.match(page, /alternates: \{ canonical \}/);
  assert.match(page, /openGraph:/);
  assert.match(page, /summary_large_image/);
  assert.match(page, /vehicleStructuredData/);
  assert.match(page, /breadcrumbStructuredData/);
  assert.doesNotMatch(page, /vehicle\.vin/);
  assert.match(seo, /'Product', 'Vehicle'/);
  assert.match(seo, /'@type': 'Offer'/);
  assert.match(seo, /mileageFromOdometer/);
});

test('sitemap and robots use the public production surface', () => {
  const sitemap = read('app/sitemap.ts');
  const robots = read('app/robots.ts');
  assert.match(sitemap, /getPublishedVehicles/);
  assert.match(sitemap, /export const revalidate = 60/);
  assert.match(sitemap, /vehicle\.updatedAt \|\| vehicle\.createdAt/);
  assert.match(sitemap, /vehicle\.image/);
  assert.match(robots, /\/admin/);
  assert.match(robots, /\/api\//);
  assert.match(robots, /sitemap\.xml/);
  assert.match(read('app/admin/layout.tsx'), /index: false/);
});

test('inventory mutations invalidate the dynamic sitemap', () => {
  for (const file of [
    'app/api/admin/vehicles/route.ts',
    'app/api/admin/vehicles/[id]/route.ts',
    'app/api/admin/vehicles/[id]/photos/route.ts',
  ]) assert.match(read(file), /revalidatePath\('\/sitemap\.xml'\)/, file);
});
