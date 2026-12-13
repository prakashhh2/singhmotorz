'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Clock3, Facebook, Instagram, MapPin, MessageCircle, Phone, Send, Youtube } from 'lucide-react';
import { useEffect, useState } from 'react';
import { businessStatus, formatHourRange, type BusinessHour } from '@/lib/business-hours';
import { dealership } from '@/lib/dealership';

type FooterSettings = { name: string; phone: string; email: string; address: string; businessHours: BusinessHour[]; timezone: string; directionsUrl: string; facebookUrl: string; messengerUrl: string; instagramUrl: string; tiktokUrl: string; youtubeUrl: string; whatsappUrl: string };
const initial: FooterSettings = { name: dealership.name, phone: dealership.phone, email: dealership.email, address: dealership.address, businessHours: [], timezone: 'America/Chicago', directionsUrl: dealership.mapsUrl, facebookUrl: dealership.facebookUrl, messengerUrl: dealership.messengerUrl, instagramUrl: '', tiktokUrl: '', youtubeUrl: '', whatsappUrl: '' };

export default function PublicFooter() {
  const [settings, setSettings] = useState(initial);
  useEffect(() => { fetch('/api/settings', { cache: 'no-store' }).then((response) => response.ok ? response.json() : null).then((next) => { if (next) setSettings(next); }).catch(() => undefined); }, []);
  const phoneHref = settings.phone ? `tel:${settings.phone.replace(/[^\d+]/g, '')}` : ''; const status = businessStatus(settings.businessHours, settings.timezone);
  const socials = [{ href: settings.facebookUrl, label: 'Facebook', icon: <Facebook size={15} /> }, { href: settings.instagramUrl, label: 'Instagram', icon: <Instagram size={15} /> }, { href: settings.tiktokUrl, label: 'TikTok', icon: <Send size={15} /> }, { href: settings.youtubeUrl, label: 'YouTube', icon: <Youtube size={15} /> }, { href: settings.messengerUrl, label: 'Messenger', icon: <MessageCircle size={15} /> }, { href: settings.whatsappUrl, label: 'WhatsApp', icon: <MessageCircle size={15} /> }].filter((item) => item.href);
  return <footer className="dynamic-home-footer"><div className="shell footer-main"><div className="footer-brand"><Image src="/Glossy Singh Motors Badge Logo.png" width={122} height={71} alt={settings.name} /><p>{settings.name}<br />Quality vehicles. Clear answers.</p></div><div className="footer-column"><h3>Explore</h3><Link href="/">Home</Link><Link href="/inventory">Inventory</Link><Link href="/financing">Financing</Link><Link href="/about">About us</Link><Link href="/contact">Contact</Link><Link href="/appointments">Book appointment</Link></div><div className="footer-column"><h3>Contact</h3>{settings.directionsUrl && <a href={settings.directionsUrl} target="_blank" rel="noreferrer"><MapPin size={14} /> {settings.address || 'Get directions'}</a>}{settings.phone && <a href={phoneHref}><Phone size={14} /> {settings.phone}</a>}{settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}<span className={status.isOpen ? 'footer-open-status' : ''}><Clock3 size={14} /> {status.label}</span></div><div className="footer-column footer-social"><h3>Business hours</h3>{settings.businessHours.map((hour) => <span key={hour.day}><Clock3 size={14} /> {hour.day}: {formatHourRange(hour)}</span>)}{socials.length > 0 && <div className="footer-social-links">{socials.map((item) => <a key={item.label} href={item.href} target="_blank" rel="noreferrer" aria-label={item.label}>{item.icon}</a>)}</div>}</div></div><div className="shell footer-bottom"><span>© {new Date().getFullYear()} {settings.name}. All rights reserved.</span><span><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms and Conditions</Link><Link href="/admin/login">Staff login</Link></span></div></footer>;
}
