import { runDemoSql } from './demo-db';

const cleanup = `
begin;
delete from public.inquiries where demo_key like 'DEMO-LEAD-%';
delete from public.vehicle_photos where vehicle_id in (select id from public.vehicles where stock_number like 'DEMO-%');
delete from public.vehicles where stock_number like 'DEMO-%';
commit;
`;

runDemoSql(cleanup, 'remove explicitly identified demo records').then(() => {
  console.log('Demo vehicles, photos, and inquiries removed.');
}).catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
