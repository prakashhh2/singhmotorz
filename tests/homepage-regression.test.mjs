import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

test('homepage keeps featured and fresh inventory sections distinct', () => {
  const page = read('app/page.tsx');
  assert.match(page, /const featuredIds = new Set\(featured\.map/);
  assert.match(page, /!featuredIds\.has\(vehicle\.id\)/);
  assert.match(page, /vehicle\.status === 'Available'/);
  assert.doesNotMatch(page, /Visit Singh Motors/);
});

test('homepage renders one shared public footer and no social placeholders', () => {
  const page = read('app/page.tsx');
  assert.equal((page.match(/<PublicFooter \/>/g) || []).length, 1);
  assert.doesNotMatch(page, /Facebook page to be added|Messenger to be added/);
});

test('review actions preserve separate read and write URLs', () => {
  const section = read('components/ReviewSection.tsx');
  assert.match(section, /googleReviewsUrl/);
  assert.match(section, /googleWriteReviewUrl/);
  assert.match(section, /href=\{writeReviewUrl\}/);
  assert.doesNotMatch(section, /Singh Motorz/);
});

test('inventory filters are URL-backed and include core discovery fields', () => {
  const browser = read('components/InventoryBrowser.tsx');
  for (const field of ['make', 'body', 'maxPrice', 'maxMileage', 'availability', 'sort']) assert.match(browser, new RegExp(`params\\.set\\('${field}'`));
  assert.match(browser, /searchParams/);
});

test('homepage discovery section has the requested premium labels and category routes', () => {
  const page = read('app/page.tsx');
  assert.match(page, /Explore our inventory/);
  assert.match(page, /Your next car starts here\./);
  assert.match(page, /Find a vehicle that fits your lifestyle and budget\./);
  assert.match(page, /Find my vehicle/);
  assert.match(page, /encodeURIComponent\(category\.body\)/);
  assert.match(page, /SUVs/);
  assert.match(page, /Sedans/);
  assert.match(page, /Trucks/);
  assert.match(page, /available\.length/);
});
