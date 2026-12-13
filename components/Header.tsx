'use client';

import Link from 'next/link';
import Image from 'next/image';
import { CalendarDays, Clock3, MapPin, Menu, Phone, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { businessStatus, formatHourRange, type BusinessHour } from '@/lib/business-hours';
import { dealership } from '@/lib/dealership';

type HeaderSettings = { name: string; phone: string; address: string; city: string; state: string; businessHours: BusinessHour[]; timezone: string };
const initial: HeaderSettings = { name: dealership.name, phone: dealership.phone, address: dealership.address, city: dealership.location, state: '', businessHours: [], timezone: 'America/Chicago' };

export default function Header({ admin = false, overlay = false }: { admin?: boolean; overlay?: boolean }) {
  const [open, setOpen] = useState(false); const [scrolled, setScrolled] = useState(false); const [settings, setSettings] = useState(initial); const pathname = usePathname();
  useEffect(() => { if (!overlay) return; const onScroll = () => setScrolled(window.scrollY > 24); onScroll(); window.addEventListener('scroll', onScroll, { passive: true }); return () => window.removeEventListener('scroll', onScroll); }, [overlay]);
  useEffect(() => { fetch('/api/settings', { cache: 'no-store' }).then((response) => response.ok ? response.json() : null).then((next) => { if (next) setSettings(next); }).catch(() => undefined); }, []);
  if (admin) return <header className="admin-top"><Link href="/" className="brand"><span className="brand-mark">SM</span><span>Singh <em>Motors</em></span></Link><Link className="back-link" href="/">View public site ↗</Link></header>;
  const phoneHref = settings.phone ? `tel:${settings.phone.replace(/[^\d+]/g, '')}` : ''; const status = businessStatus(settings.businessHours, settings.timezone); const active = (path: string) => pathname === path ? ' active' : '';
  const headerClass = `site-header${overlay ? ' site-header-overlay' : ''}${scrolled ? ' scrolled' : ''}`;
  return <><header className={headerClass}><div className="header-contact-strip"><div className="shell"><span><MapPin size={13} /> {settings.address || [settings.city, settings.state].filter(Boolean).join(', ')}</span>{settings.businessHours.length > 0 && <span className={status.isOpen ? 'open-status' : 'closed-status'}><Clock3 size={13} /> {status.label}{status.today && !status.today.closed ? ` · ${formatHourRange(status.today)}` : ''}</span>}{settings.phone && <a href={phoneHref}><Phone size={13} /> {settings.phone}</a>}</div></div><div className="shell nav-wrap"><Link href="/" className="brand brand-logo" aria-label={`${settings.name} home`}><Image src="/Glossy Singh Motors Badge Logo.png" width={112} height={65} alt={settings.name} priority /></Link><button className="menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <X size={22} /> : <Menu size={22} />}</button><nav className={open ? 'nav open' : 'nav'}><Link className={active('/inventory')} href="/inventory" onClick={() => setOpen(false)}>Inventory</Link><Link className={active('/financing')} href="/financing" onClick={() => setOpen(false)}>Financing</Link><Link className={active('/about')} href="/about" onClick={() => setOpen(false)}>About</Link><Link className={active('/contact')} href="/contact" onClick={() => setOpen(false)}>Contact</Link><Link className={`appointment-link${active('/appointments')}`} href="/appointments" onClick={() => setOpen(false)}><CalendarDays size={15} /> Book appointment</Link>{settings.phone && <a className="phone-link" href={phoneHref}><Phone size={15} /> {settings.phone}</a>}</nav></div></header>{(pathname === '/privacy' || pathname === '/terms') && <aside className="legal-review-disclosure"><div className="shell"><strong>External review platforms</strong><p>Some review content, ratings, profile images, and links on this site are supplied live by third-party platforms such as Google Maps. They remain subject to the provider&apos;s policies and may change or become unavailable. Review content is displayed with provider attribution and is not permanently stored in our database.</p></div></aside>}</>;
}
