import type { PoolConfig } from 'pg';

const sslUrlParameters = ['sslmode', 'sslrootcert', 'sslcert', 'sslkey'];

export function isSupabasePostgresUrl(rawUrl = process.env.DATABASE_URL || '') {
  try {
    const hostname = new URL(rawUrl).hostname;
    return hostname.endsWith('.supabase.com') || hostname.endsWith('.supabase.co');
  } catch {
    return false;
  }
}

export function getDatabaseCaCertificate() {
  const encoded = process.env.DATABASE_CA_CERT_BASE64?.replace(/\s/g, '');
  if (!encoded) return undefined;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || encoded.length % 4 !== 0) {
    throw new Error('DATABASE_CA_CERT_BASE64 must contain a valid Base64-encoded PEM certificate.');
  }
  const certificate = Buffer.from(encoded, 'base64').toString('utf8');
  if (!certificate.includes('-----BEGIN CERTIFICATE-----') || !certificate.includes('-----END CERTIFICATE-----')) {
    throw new Error('DATABASE_CA_CERT_BASE64 must decode to a PEM certificate.');
  }
  return certificate;
}

export function getPostgresPoolConfig(rawUrl: string, options: Omit<PoolConfig, 'connectionString' | 'ssl'> = {}): PoolConfig {
  const connection = new URL(rawUrl);
  for (const parameter of sslUrlParameters) connection.searchParams.delete(parameter);
  const ca = getDatabaseCaCertificate();

  return {
    ...options,
    connectionString: connection.toString(),
    // Keep CA and hostname verification enabled. Removing URL SSL parameters
    // prevents node-postgres from replacing this explicit configuration.
    ssl: { ...(ca ? { ca } : {}), rejectUnauthorized: true },
  };
}

export function getDatabaseSslConfigError() {
  if (process.env.NODE_ENV !== 'production' || !isSupabasePostgresUrl()) return null;
  try {
    if (!getDatabaseCaCertificate()) return 'DATABASE_CA_CERT_BASE64 is required for production Supabase PostgreSQL connections.';
  } catch {
    return 'DATABASE_CA_CERT_BASE64 must be a valid Base64-encoded PEM certificate.';
  }
  return null;
}
