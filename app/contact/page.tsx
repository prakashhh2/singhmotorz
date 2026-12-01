import Header from '@/components/Header';
import InquiryForm from '@/components/InquiryForm';
import { Clock3, MapPin, Phone } from 'lucide-react';
import { dealership } from '@/lib/dealership';

export default function ContactPage() {
  return <><Header /><main className="shell"><section className="contact-grid"><div><p className="eyebrow">Contact us</p><h1>Have a question? We’re here.</h1><p style={{color:'var(--muted)',lineHeight:1.7,maxWidth:500}}>Whether you found a vehicle you like or are just getting started, send a note and our team will get back to you.</p><InquiryForm /></div><aside className="contact-card"><h2>{dealership.name}</h2><p>Good cars. Clear answers. A local team ready to help.</p>{dealership.address && <div className="visit-detail"><MapPin size={18}/><div><strong>Visit</strong><span>{dealership.address}</span></div></div>}<div className="visit-detail" style={{marginTop:20}}><Clock3 size={18}/><div><strong>Hours</strong><span>{dealership.hours.filter(Boolean).map((hour) => <span key={hour}>{hour}<br /></span>)}</span></div></div>{dealership.phone && <div className="visit-detail" style={{marginTop:20}}><Phone size={18}/><div><strong>Phone</strong><span><a href={dealership.phoneHref}>{dealership.phone}</a></span></div></div>}{dealership.email && <div className="visit-detail" style={{marginTop:20}}><div><strong>Email</strong><span><a href={`mailto:${dealership.email}`}>{dealership.email}</a></span></div></div>}</aside></section></main></>;
}
