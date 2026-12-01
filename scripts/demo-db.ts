import { config } from 'dotenv';
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Pool } from 'pg';

config({ path: '.env.local', override: true });
config({ path: '.env', override: false });

function databaseUrl() {
  const value = process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL;
  if (!value) throw new Error('DATABASE_URL or DATABASE_MIGRATION_URL is required.');
  return value;
}

function createPool() {
  const rawUrl = databaseUrl();
  const connection = new URL(rawUrl);
  const sslMode = connection.searchParams.get('sslmode');
  connection.searchParams.delete('sslmode');
  connection.searchParams.delete('sslrootcert');
  const caPath = process.env.DATABASE_SSL_CA;
  const remote = !['localhost', '127.0.0.1', '::1'].includes(connection.hostname);
  return { remote, pool: new Pool({
    connectionString: connection.toString(),
    max: 1,
    connectionTimeoutMillis: 5_000,
    ssl: remote || sslMode ? caPath ? { ca: readFileSync(caPath, 'utf8'), rejectUnauthorized: true } : { rejectUnauthorized: process.env.NODE_ENV === 'production' } : undefined,
  }) };
}

async function confirmRemote(action: string, remote: boolean) {
  if (process.env.VERCEL_ENV === 'production' || process.env.APP_ENV === 'production' || process.env.NODE_ENV === 'production') throw new Error('Demo database commands are blocked in production.');
  if (!remote || process.argv.includes('--yes')) return;
  if (!process.stdin.isTTY) throw new Error(`${action} targets a remote database. Re-run interactively or pass --yes after verifying the database is non-production.`);
  const readline = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await readline.question(`This will ${action} on a remote database. Type DEMO-DATABASE to continue: `);
  readline.close();
  if (answer.trim() !== 'DEMO-DATABASE') throw new Error('Confirmation did not match. No changes were made.');
}

export async function runDemoSql(sql: string, action: string) {
  const { remote, pool } = createPool();
  try {
    await confirmRemote(action, remote);
    await pool.query(sql);
  } finally {
    await pool.end();
  }
}
