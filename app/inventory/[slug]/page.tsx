import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import VehicleDetail from '@/components/VehicleDetail';
import { getPublishedVehicles } from '@/lib/public-vehicles';
import { getPublicSettings } from '@/lib/settings';
import { absoluteUrl, breadcrumbStructuredData, safeJsonLd, vehicleLabel, vehicleSeoDescription, vehicleStructuredData } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [inventory, settings] = await Promise.all([getPublishedVehicles().catch(() => []), getPublicSettings()]);
  const vehicle = inventory.find((item) => item.slug === slug);
  if (!vehicle) return { title: 'Vehicle Details | Singh Motors', robots: { index: false, follow: false } };
  const title = `${vehicleLabel(vehicle)} | ${settings.name}`;
  const description = vehicleSeoDescription(vehicle, settings);
  const canonical = absoluteUrl(`/inventory/${encodeURIComponent(vehicle.slug)}`);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: 'website', siteName: settings.name, images: [{ url: vehicle.image || absoluteUrl('/Glossy Singh Motors Badge Logo.png'), alt: vehicleLabel(vehicle) }] },
    twitter: { card: 'summary_large_image', title, description, images: [vehicle.image || absoluteUrl('/Glossy Singh Motors Badge Logo.png')] },
  };
}

export default async function VehiclePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const settings = await getPublicSettings();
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
  const canonical = absoluteUrl(`/inventory/${encodeURIComponent(vehicle.slug)}`);
  const vehicleSchema = vehicleStructuredData(vehicle, settings, canonical);
  const breadcrumbSchema = breadcrumbStructuredData([
    { name: settings.name, url: absoluteUrl('/') },
    { name: 'Inventory', url: absoluteUrl('/inventory') },
    { name: vehicleLabel(vehicle), url: canonical },
  ]);
  return <><Header /><VehicleDetail initialVehicle={vehicle} relatedVehicles={relatedVehicles} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(vehicleSchema) }} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }} /></>;
}
