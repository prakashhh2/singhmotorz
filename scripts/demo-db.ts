import { config } from 'dotenv';
import { createInterface } from 'node:readline/promises';
import { Pool } from 'pg';
import { getPostgresPoolConfig } from '../lib/postgres';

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
  const remote = !['localhost', '127.0.0.1', '::1'].includes(connection.hostname);
  return { remote, pool: new Pool(getPostgresPoolConfig(rawUrl, { max: 1, connectionTimeoutMillis: 5_000 })) };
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
