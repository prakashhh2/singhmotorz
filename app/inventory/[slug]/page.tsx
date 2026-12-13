import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import VehicleDetail from '@/components/VehicleDetail';
import { getPublishedVehicles } from '@/lib/public-vehicles';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = (await getPublishedVehicles().catch(() => [])).find((item) => item.slug === slug);
  if (!vehicle) return { title: 'Vehicle Details | Singh Motors' };
  const title = `${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.trim ? ` ${vehicle.trim}` : ''} | Singh Motors`;
  return { title, description: vehicle.description || `${title} available at Singh Motors in Tickfaw, Louisiana. View photos, pricing, mileage, and vehicle details.` };
}

export default async function VehiclePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let inventory;
  try {
    inventory = await getPublishedVehicles();
  } catch (error) {
    console.error('Vehicle detail data load failed:', error instanceof Error ? error.message : error);
    return <><Header /><main className="content-narrow"><p className="eyebrow">Inventory unavailable</p><h1>We could not load this vehicle.</h1><p>Please try again shortly.</p></main></>;
  }
  const vehicle = inventory.find((item) => item.slug === slug);
  if (!vehicle) notFound();
  const relatedVehicles = inventory
    .filter((item) => item.id !== vehicle.id)
    .map((item) => ({ item, score: (item.body === vehicle.body ? 3 : 0) + (item.make === vehicle.make ? 2 : 0) + (Math.abs(item.price - vehicle.price) <= Math.max(vehicle.price * .25, 5000) ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map(({ item }) => item);
  return <><Header /><VehicleDetail initialVehicle={vehicle} relatedVehicles={relatedVehicles} /></>;
}
