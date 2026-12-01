'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Menu, Phone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { dealership } from '@/lib/dealership';

export default function Header({ admin = false, overlay = false }: { admin?: boolean; overlay?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    if (!overlay) return;
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [overlay]);
  if (admin) return <header className="admin-top"><Link href="/" className="brand"><span className="brand-mark">SM</span><span>Singh <em>Motors</em></span></Link><Link className="back-link" href="/">View public site ↗</Link></header>;
  const headerClass = `site-header${overlay ? ' site-header-overlay' : ''}${scrolled ? ' scrolled' : ''}`;
  return <header className={headerClass}><div className="shell nav-wrap"><Link href="/" className="brand brand-logo" aria-label="Singh Motors home"><Image src="/Glossy Singh Motors Badge Logo.png" width={112} height={54} alt="Singh Motors" priority /></Link><button className="menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <X size={22} /> : <Menu size={22} />}</button><nav className={open ? 'nav open' : 'nav'}><Link href="/inventory" onClick={() => setOpen(false)}>Inventory</Link><Link href="/financing" onClick={() => setOpen(false)}>Financing</Link><Link href="/about" onClick={() => setOpen(false)}>About</Link><Link href="/contact" onClick={() => setOpen(false)}>Contact</Link><a className="phone-link" href={dealership.phoneHref}><Phone size={15} /> {dealership.phone}</a></nav></div></header>;
}
