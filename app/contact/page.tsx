import Header from '@/components/Header';
import InquiryForm from '@/components/InquiryForm';
import { CalendarDays, Clock3, MapPin, Phone } from 'lucide-react';
import { getPublicSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  const settings = await getPublicSettings();
  return <><Header /><main className="shell"><section className="contact-grid"><div><p className="eyebrow">Contact us</p><h1>Have a question? We’re here.</h1><p style={{color:'var(--muted)',lineHeight:1.7,maxWidth:500}}>Whether you found a vehicle you like or are just getting started, send a note and our team will get back to you.</p><InquiryForm /></div><aside className="contact-card"><h2>{settings.name}</h2><p>{settings.description}</p>{settings.address && <div className="visit-detail"><MapPin size={18}/><div><strong>Visit</strong><span>{settings.address}</span></div></div>}<div className="visit-detail" style={{marginTop:20}}><Clock3 size={18}/><div><strong>Hours</strong><span>{settings.businessHours.map((hour) => <span key={hour.day}>{hour.day}: {hour.closed ? 'Closed' : `${hour.open}–${hour.close}`}<br /></span>)}</span></div></div>{settings.phone && <div className="visit-detail" style={{marginTop:20}}><Phone size={18}/><div><strong>Phone</strong><span><a href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}>{settings.phone}</a></span></div></div>}{settings.email && <div className="visit-detail" style={{marginTop:20}}><div><strong>Email</strong><span><a href={`mailto:${settings.email}`}>{settings.email}</a></span></div></div>}</aside></section><div className="contact-appointment-cta"><CalendarDays size={21}/><p>Need to visit in person?</p><a className="button button-green" href="/appointments">Book an appointment</a></div></main></>;
}
