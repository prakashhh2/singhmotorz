import Image from 'next/image';
import type { Metadata } from 'next';
import { CheckCircle2 } from 'lucide-react';
import Header from '@/components/Header';
import FinancingForm from '@/components/FinancingForm';
import { getPublishedVehicles } from '@/lib/public-vehicles';
import { isUuid } from '@/lib/financing';
import { getPublicSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Financing Options | Singh Motors Tickfaw', description: 'Explore financing options and send a pre-qualification request to Singh Motors in Tickfaw, Louisiana. No credit inquiry is performed by this form.', alternates: { canonical: '/financing' } };

export default async function FinancingPage({ searchParams }: { searchParams: Promise<{ vehicle?: string | string[] }> }) {
  const params = await searchParams;
  const requestedVehicleId = Array.isArray(params.vehicle) ? params.vehicle[0] : params.vehicle;
  const vehicleId = requestedVehicleId && isUuid(requestedVehicleId) ? requestedVehicleId : undefined;
  const [vehicles, settings] = await Promise.all([vehicleId ? getPublishedVehicles().catch(() => []) : Promise.resolve([]), getPublicSettings()]);
  const vehicle = vehicles.find((item) => item.id === vehicleId);

  return <><Header /><main className="financing-page"><section className="financing-intro shell"><div><p className="eyebrow">Singh Motors financing</p><h1>Your next car starts here.</h1><p>{settings.financingInfo}</p>{settings.phone && <a className="financing-phone-link" href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}>Questions? Call {settings.phone}</a>}</div><div className="financing-intro-mark"><span>SM</span><small>Move forward<br />with confidence.</small></div></section><section className="financing-layout shell"><div className="financing-card"><FinancingForm initialVehicleId={vehicle?.id} vehicleLabel={vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`.trim() : undefined} /></div><aside className="financing-showcase"><div className="financing-photo"><Image fill priority sizes="(max-width: 900px) 100vw, 52vw" src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=85" alt="Premium black sports car in a studio" /><span className="financing-photo-label">SINGH MOTORS / FINANCING</span></div><div className="financing-showcase-copy"><p className="eyebrow">The road ahead looks good</p><h2>Support for the move you&apos;re ready to make.</h2><ul><li><CheckCircle2 size={18} aria-hidden="true" /><span>Simple application process</span></li><li><CheckCircle2 size={18} aria-hidden="true" /><span>Personalized dealership guidance</span></li><li><CheckCircle2 size={18} aria-hidden="true" /><span>Clear, honest next steps</span></li><li><CheckCircle2 size={18} aria-hidden="true" /><span>No credit inquiry through this form</span></li></ul><p className="financing-info-copy">{settings.warrantyInfo}</p></div><p className="financing-showcase-foot">YOUR JOURNEY. YOUR NEXT VEHICLE.</p></aside></section></main></>;
}
