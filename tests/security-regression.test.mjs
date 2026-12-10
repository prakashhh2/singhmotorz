import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

function routeFiles(directory) {
  const result = [];
  for (const entry of fs.readdirSync(path.join(root, directory), { withFileTypes: true })) {
    const relative = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...routeFiles(relative));
    else if (entry.name === 'route.ts') result.push(relative);
  }
  return result;
}

test('public vehicle mapping never exposes VIN by default', () => {
  const mapper = read('lib/vehicle-mapper.ts');
  assert.match(mapper, /includePrivate && row\.vin/);
  assert.match(read('lib/public-vehicles.ts'), /from\('published_vehicles'\)/);
  assert.doesNotMatch(read('lib/public-vehicles.ts'), /select\([^)]*vin/);
});

test('admin state-changing routes require origin and staff checks', () => {
  for (const file of routeFiles('app/api/admin')) {
    const source = read(file);
    assert.match(source, /getStaffContext/, file);
    if (/export async function (POST|PATCH|DELETE)/.test(source)) assert.match(source, /isTrustedMutationOrigin/, file);
  }
});

test('image input policy rejects unsafe transport and file types', () => {
  const security = read('lib/security.ts');
  assert.match(security, /url\.protocol === 'https:'/);
  assert.match(security, /10 \* 1024 \* 1024/);
  assert.match(security, /image\/jpeg/);
  assert.doesNotMatch(security, /image\/svg\+xml/);
});

test('admin API errors do not return raw backend messages', () => {
  for (const file of routeFiles('app/api/admin')) {
    assert.doesNotMatch(read(file), /NextResponse\.json\(\{ error: error\.message/);
  }
});

test('public reviews are server-loaded from the published projection', () => {
  const section = read('components/ReviewSection.tsx');
  assert.doesNotMatch(section, /use client|\/api\/reviews/);
  assert.match(read('lib/reviews/sources.ts'), /from\('published_reviews'\)/);
  assert.match(read('supabase/migrations/202612100007_persistent_reviews.sql'), /grant select on public\.published_reviews/);
});

test('production checks and supported runtime are declared', () => {
  const packageJson = JSON.parse(read('package.json'));
  assert.equal(packageJson.engines.node, '>=20.9.0');
  assert.equal(packageJson.scripts.lint, 'eslint .');
  assert.match(packageJson.scripts.test, /tsx --test tests\/reviews\.test\.ts tests\/reviews-import\.test\.ts/);
  assert.match(packageJson.dependencies.next, /16\.5/);
  assert.equal(packageJson.overrides['cross-spawn'], '7.1.2');
});

test('PostgreSQL TLS configuration is explicit and cannot be downgraded by URL parameters', () => {
  const postgres = read('lib/postgres.ts');
  assert.match(postgres, /DATABASE_CA_CERT_BASE64/);
  for (const parameter of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey']) assert.match(postgres, new RegExp(`['"]${parameter}['"]`));
  assert.match(postgres, /rejectUnauthorized: true/);
  assert.doesNotMatch(postgres, /rejectUnauthorized: false/);
  assert.match(read('app/api/auth/[...all]/route.ts'), /runtime = 'nodejs'/);
  assert.match(read('scripts/demo-db.ts'), /getPostgresPoolConfig/);
});
