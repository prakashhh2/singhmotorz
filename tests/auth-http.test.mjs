import assert from 'node:assert/strict';
import test from 'node:test';

const baseUrl = process.env.AUTH_TEST_BASE_URL;

async function request(path, options = {}) {
  return fetch(new URL(path, baseUrl), { redirect: 'manual', ...options });
}

test('HTTP auth boundary rejects unauthenticated admin pages and APIs', { skip: !baseUrl }, async () => {
  const page = await request('/admin/vehicles');
  assert.ok([307, 308].includes(page.status));
  assert.match(page.headers.get('location') || '', /\/admin\/login/);

  const api = await request('/api/admin/vehicles');
  assert.equal(api.status, 401);
  assert.equal(api.headers.get('cache-control'), 'private, no-store');
});

test('HTTP login page is standalone', { skip: !baseUrl }, async () => {
  const response = await request('/admin/login');
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.doesNotMatch(html, /admin-sidebar|Dashboard|Sign out/);
  assert.match(html, /Your dealership/);
});
