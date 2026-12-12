'use client';

import Link from 'next/link';
import Image from 'next/image';
import { CalendarDays, Menu, Phone, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { dealership } from '@/lib/dealership';

export default function Header({ admin = false, overlay = false }: { admin?: boolean; overlay?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [phone, setPhone] = useState(dealership.phone);
  const pathname = usePathname();
  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [overlay]);
  useEffect(() => { fetch('/api/settings', { cache: 'no-store' }).then((response) => response.ok ? response.json() : null).then((settings) => { if (settings?.phone) setPhone(settings.phone); }).catch(() => undefined); }, []);
  if (admin) return <header className="admin-top"><Link href="/" className="brand"><span className="brand-mark">SM</span><span>Singh <em>Motors</em></span></Link><Link className="back-link" href="/">View public site ↗</Link></header>;
  const headerClass = `site-header${overlay ? ' site-header-overlay' : ''}${scrolled ? ' scrolled' : ''}`;
  const phoneHref = phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : '';
  return <><header className={headerClass}><div className="shell nav-wrap"><Link href="/" className="brand brand-logo" aria-label="Singh Motors home"><Image src="/Glossy Singh Motors Badge Logo.png" width={112} height={65} alt="Singh Motors" priority /></Link><button className="menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <X size={22} /> : <Menu size={22} />}</button><nav className={open ? 'nav open' : 'nav'}><Link href="/inventory" onClick={() => setOpen(false)}>Inventory</Link><Link className={`financing-link${pathname === '/financing' ? ' active' : ''}`} href="/financing" onClick={() => setOpen(false)}>Financing</Link><Link href="/about" onClick={() => setOpen(false)}>About</Link><Link href="/contact" onClick={() => setOpen(false)}>Contact</Link><Link className="appointment-link" href="/appointments" onClick={() => setOpen(false)}><CalendarDays size={15} /> Book appointment</Link>{phone && <a className="phone-link" href={phoneHref}><Phone size={15} /> {phone}</a>}</nav></div></header>{(pathname === '/privacy' || pathname === '/terms') && <aside className="legal-review-disclosure"><div className="shell"><strong>External review platforms</strong><p>Some review content, ratings, profile images, and links on this site are supplied live by third-party platforms such as Google Maps. They remain subject to the provider&apos;s policies and may change or become unavailable. Review content is displayed with provider attribution and is not permanently stored in our database.</p></div></aside>}</>;
}
