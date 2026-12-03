import { betterAuth } from 'better-auth';
import { admin } from 'better-auth/plugins';
import { Pool } from 'pg';
import { readFileSync } from 'node:fs';

const databaseUrl = process.env.DATABASE_URL;
const baseURL = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
const trustedOrigins = [
  baseURL,
  ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean),
];

const globalForAuth = globalThis as typeof globalThis & { __singhAuthPool?: Pool };

function createDatabase(url = databaseUrl) {
  if (globalForAuth.__singhAuthPool && url === databaseUrl) return globalForAuth.__singhAuthPool;

  // Keep the module importable during builds; requests still return a clear
  // configuration error until DATABASE_URL and BETTER_AUTH_SECRET are set.
  const connection = new URL(url || 'postgresql://localhost:5432/singh_motors');
  const isSupabase = connection.hostname.endsWith('.supabase.com') || connection.hostname.endsWith('.supabase.co');
  // node-postgres replaces the explicit `ssl` object when sslmode/sslrootcert
  // appears in the URL, so extract SSL settings before creating the Pool.
  const sslMode = connection.searchParams.get('sslmode');
  connection.searchParams.delete('sslmode');
  connection.searchParams.delete('sslrootcert');
  const caPath = process.env.DATABASE_SSL_CA;

  const pool = new Pool({
    connectionString: connection.toString(),
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
    ssl: isSupabase || sslMode
      ? caPath
        ? { ca: readFileSync(caPath, 'utf8'), rejectUnauthorized: true }
        : { rejectUnauthorized: process.env.NODE_ENV === 'production' }
      : undefined,
  });
  if (url === databaseUrl) globalForAuth.__singhAuthPool = pool;
  return pool;
}

export function getAuthConfigError() {
  if (!process.env.BETTER_AUTH_SECRET || process.env.BETTER_AUTH_SECRET.length < 32) return 'BETTER_AUTH_SECRET must be at least 32 characters.';
  if (process.env.NODE_ENV === 'production' && !process.env.BETTER_AUTH_URL) return 'BETTER_AUTH_URL is missing in production.';
  try {
    const url = new URL(baseURL);
    if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:') return 'BETTER_AUTH_URL must use https:// in production.';
    if (!['http:', 'https:'].includes(url.protocol)) return 'BETTER_AUTH_URL must use http:// or https://.';
  } catch {
    return 'BETTER_AUTH_URL is not a valid URL.';
  }
  try {
    const url = new URL(process.env.DATABASE_URL || '');
    if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') return 'DATABASE_URL must use postgres:// or postgresql://.';
    if (!url.hostname || !url.username || !url.password || !url.pathname.slice(1)) return 'DATABASE_URL must include a PostgreSQL host, username, password, and database name.';
    return null;
  } catch {
    return 'DATABASE_URL is not a valid PostgreSQL URL.';
  }
}

export function hasValidAuthConfig() {
  return !getAuthConfigError();
}

const commonOptions = {
  database: createDatabase(),
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins,
  telemetry: { enabled: false },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    ...(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL ? {
      sendResetPassword: async ({ user, url }: { user: { email: string }; url: string }) => {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.RESEND_FROM_EMAIL,
            to: user.email,
            subject: 'Reset your Singh Motors staff password',
            text: `Use this link to reset your staff password: ${url}`,
          }),
        });
      },
    } : {}),
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    enabled: true,
    storage: 'database',
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
    },
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === 'production',
  },
} as const;

export const auth = betterAuth(commonOptions);

// The provisioning tool uses Better Auth's supported admin API, but the admin
// plugin is intentionally not mounted in the application auth instance.
export function createProvisioningAuth() {
  return betterAuth({
    ...commonOptions,
    database: createDatabase(process.env.DATABASE_MIGRATION_URL || databaseUrl),
    plugins: [admin({ defaultRole: 'admin' })],
  });
}
