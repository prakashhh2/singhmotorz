import Header from '@/components/Header';
import type { Metadata } from 'next';
import AppointmentForm from '@/components/AppointmentForm';
import { getPublishedVehicles } from '@/lib/public-vehicles';
import { getPublicSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Book an Appointment | Singh Motors', description: 'Schedule a visit or test drive at Singh Motors in Tickfaw, Louisiana.', alternates: { canonical: '/appointments' } };

export default async function AppointmentsPage() {
  const [vehicles, settings] = await Promise.all([getPublishedVehicles().catch(() => []), getPublicSettings()]);
  return <><Header /><main className="shell"><section className="page-intro appointment-intro"><p className="eyebrow">Book an appointment</p><h1>Let’s make time<br />for the right vehicle.</h1><p>Tell us when you would like to visit. Your request is saved for our team and remains pending until Singh Motors confirms the time.</p></section><section className="contact-grid appointment-layout"><AppointmentForm vehicles={vehicles.map((vehicle) => ({ id: vehicle.id, label: `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.trim}`.trim() }))} hours={settings.businessHours} timezone={settings.timezone} /><aside className="contact-card"><h2>{settings.name}</h2><p>{settings.description}</p><p>Appointments are scheduled in {settings.timezone}. Requested times are not guaranteed until confirmed by our team.</p>{settings.phone && <p><a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}>{settings.phone}</a></p>}</aside></section></main></>;
}
