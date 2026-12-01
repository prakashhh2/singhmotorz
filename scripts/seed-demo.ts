import { readFileSync } from 'node:fs';
import { runDemoSql } from './demo-db';

runDemoSql(readFileSync('supabase/seed.sql', 'utf8'), 'seed demo records').then(() => {
  console.log('Demo vehicles and inquiries seeded.');
}).catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
