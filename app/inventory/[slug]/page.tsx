import { notFound } from 'next/navigation';
import Header from '@/components/Header';
import VehicleDetail from '@/components/VehicleDetail';
import { getPublishedVehicles } from '@/lib/public-vehicles';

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
  return <><Header /><VehicleDetail initialVehicle={vehicle} /></>;
}
