import Header from '@/components/Header';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import InventoryBrowser from '@/components/InventoryBrowser';
import { Vehicle } from '@/lib/data';
import { getPublishedVehicles } from '@/lib/public-vehicles';

export const metadata: Metadata = { title: 'Used Car Inventory | Singh Motors Tickfaw', description: 'Browse current used cars, SUVs, and trucks available at Singh Motors in Tickfaw, Louisiana.', alternates: { canonical: '/inventory' } };

export default async function InventoryPage() {
  let vehicles: Vehicle[] = [];
  let dataError = '';
  try {
    vehicles = await getPublishedVehicles();
  } catch (error) {
    console.error('Inventory page data load failed:', error instanceof Error ? error.message : error);
    dataError = 'Inventory is temporarily unavailable. Please try again shortly.';
  }
  return <><Header /><main className="shell"><section className="page-intro"><p className="eyebrow">Our current lot</p><h1>Find your next vehicle.</h1><p>Browse our available pre-owned inventory. Every listing has clear pricing and the details you need to make a confident decision.</p></section><Suspense fallback={<div className="empty-state" aria-busy="true">Loading inventory filters…</div>}><InventoryBrowser initialVehicles={vehicles} dataError={dataError} /></Suspense></main><div style={{height:90}} /></>;
}
