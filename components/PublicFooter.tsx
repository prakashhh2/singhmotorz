'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Clock3, MapPin, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { dealership } from '@/lib/dealership';

type Settings = { name: string; phone: string; email: string; address: string; businessHours: Array<{ day: string; open: string; close: string; closed?: boolean }>; mapsUrl: string; facebookUrl: string; instagramUrl: string };
const initial: Settings = { name: dealership.name, phone: dealership.phone, email: dealership.email, address: dealership.address, businessHours: dealership.hours.filter(Boolean).map((hour, index) => ({ day: index === 0 ? 'Hours' : 'Additional', open: hour, close: '' })), mapsUrl: dealership.mapsUrl, facebookUrl: dealership.facebookUrl, instagramUrl: '' };

export default function PublicFooter() {
  const [settings, setSettings] = useState(initial);
  useEffect(() => { fetch('/api/settings', { cache: 'no-store' }).then((response) => response.ok ? response.json() : null).then((next) => { if (next) setSettings(next); }).catch(() => undefined); }, []);
  const phoneHref = settings.phone ? `tel:${settings.phone.replace(/[^\d+]/g, '')}` : '';
  return <footer className="dynamic-home-footer"><div className="shell footer-main"><div className="footer-brand"><Image src="/Glossy Singh Motors Badge Logo.png" width={122} height={59} alt={settings.name} /><p>{settings.name}<br />Quality vehicles. Clear answers.</p></div><div className="footer-column"><h3>Explore</h3><Link href="/inventory">Inventory</Link><Link href="/appointments">Book appointment</Link><Link href="/financing">Financing</Link><Link href="/about">About us</Link><Link href="/contact">Contact</Link></div><div className="footer-column"><h3>Visit us</h3>{settings.mapsUrl ? <a href={settings.mapsUrl} target="_blank" rel="noreferrer"><MapPin size={14}/> {settings.address || 'Get directions'}</a> : <span><MapPin size={14}/> {settings.address || 'Address to be confirmed'}</span>}{settings.businessHours.map((hour) => <span key={hour.day}><Clock3 size={14}/> {hour.day}: {hour.closed ? 'Closed' : `${hour.open}${hour.close ? `–${hour.close}` : ''}`}</span>)}{settings.phone && <a href={phoneHref}><Phone size={14}/> {settings.phone}</a>}{settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}</div><div className="footer-column footer-social"><h3>Connect</h3>{settings.facebookUrl && <a href={settings.facebookUrl} target="_blank" rel="noreferrer">Facebook</a>}{settings.instagramUrl && <a href={settings.instagramUrl} target="_blank" rel="noreferrer">Instagram</a>}<Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms of Service</Link><Link href="/admin/login">Staff login</Link></div></div><div className="shell footer-bottom"><span>© {new Date().getFullYear()} {settings.name}. All rights reserved.</span></div></footer>;
}
