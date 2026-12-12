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
    assert.match(source, /requireStaffContext/, file);
    if (/export async function (POST|PATCH|DELETE)/.test(source)) assert.match(source, /isTrustedMutationOrigin/, file);
  }
});

test('admin shell is isolated from authentication routes', () => {
  assert.doesNotMatch(read('app/admin/layout.tsx'), /AdminNav|admin-shell/);
  assert.match(read('app/admin/(protected)/layout.tsx'), /getStaffContext/);
  assert.match(read('app/admin/(protected)/layout.tsx'), /AdminNav/);
  assert.match(read('app/admin/(auth)/login/page.tsx'), /getStaffContext/);
  assert.doesNotMatch(read('components/AdminLoginForm.tsx'), /AdminNav|admin-shell|admin-sidebar/);
});

test('admin authorization fails closed and rejects unsafe redirects', () => {
  const auth = read('lib/api-auth.ts');
  const proxy = read('proxy.ts');
  assert.match(auth, /auth\.api\.getSession/);
  assert.match(auth, /staff\.role !== 'admin'/);
  assert.match(auth, /staff\.banned/);
  assert.match(auth, /status: 403/);
  assert.match(auth, /Cache-Control.*private, no-store/);
  assert.match(proxy, /\/api\/admin\/:path\*/);
  assert.match(proxy, /status: 401/);
  assert.match(read('lib/safe-redirect.ts'), /startsWith\('\/admin'\)/);
  assert.match(read('lib/safe-redirect.ts'), /return '\/admin'/);
});

test('public Supabase access is limited to projection views', () => {
  const migration = read('supabase/migrations/202612120011_admin_public_surface_hardening.sql');
  const publicVehicles = read('lib/public-vehicles.ts');
  assert.match(migration, /revoke all on public\.vehicles from anon, authenticated/);
  assert.match(migration, /revoke all on public\.vehicle_photos from anon, authenticated/);
  assert.match(migration, /published_vehicle_photos/);
  assert.match(publicVehicles, /from\('published_vehicle_photos'\)/);
  assert.doesNotMatch(publicVehicles, /from\('vehicles'\)/);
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

test('financing requests keep customer data server-side and protected', () => {
  const route = read('app/api/financing/route.ts');
  const migration = read('supabase/migrations/202612120008_financing_requests.sql');
  assert.match(route, /createSupabaseAdminClient/);
  assert.match(route, /consume_public_rate_limit/);
  assert.match(route, /create_financing_request/);
  assert.doesNotMatch(route, /console\.error\([^)]*phone/);
  assert.match(migration, /alter table public\.financing_requests enable row level security/);
  assert.match(migration, /revoke all on public\.financing_requests from anon, authenticated/);
  assert.match(migration, /consent_to_contact boolean not null default false check \(consent_to_contact = true\)/);
});

test('financing submissions are integrated into the existing leads inbox', () => {
  const migration = read('supabase/migrations/202612120009_financing_leads_integration.sql');
  const leads = read('app/admin/(protected)/leads/page.tsx');
  assert.match(migration, /lead_source text not null default 'Website inquiry'/);
  assert.match(migration, /'Financing'/);
  assert.match(migration, /create or replace function public\.create_financing_request/);
  assert.match(leads, /lead_source/);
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
