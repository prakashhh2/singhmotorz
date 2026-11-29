import { betterAuth } from 'better-auth';
import { admin } from 'better-auth/plugins';
import { Pool } from 'pg';
import { readFileSync } from 'node:fs';

const databaseUrl = process.env.DATABASE_URL;
const baseURL = process.env.BETTER_AUTH_URL || 'http://localhost:3000';
const trustedOrigins = [
  baseURL,
  ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean),
];

function createDatabase() {
  const connection = new URL(databaseUrl!);
  const isSupabase = connection.hostname.endsWith('.supabase.com') || connection.hostname.endsWith('.supabase.co');
  // node-postgres replaces the explicit `ssl` object when sslmode/sslrootcert
  // appears in the URL, so extract SSL settings before creating the Pool.
  const sslMode = connection.searchParams.get('sslmode');
  connection.searchParams.delete('sslmode');
  connection.searchParams.delete('sslrootcert');
  const caPath = process.env.DATABASE_SSL_CA;

  return new Pool({
    connectionString: connection.toString(),
    max: 5,
    ssl: isSupabase || sslMode
      ? caPath
        ? { ca: readFileSync(caPath, 'utf8'), rejectUnauthorized: true }
        : { rejectUnauthorized: process.env.NODE_ENV === 'production' }
      : undefined,
  });
}

export function getAuthConfigError() {
  if (!process.env.BETTER_AUTH_SECRET) return 'BETTER_AUTH_SECRET is missing.';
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
    plugins: [admin({ defaultRole: 'admin' })],
  });
}
