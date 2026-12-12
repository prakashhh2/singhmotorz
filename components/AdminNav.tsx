'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, CarFront, ClipboardList, ExternalLink, Gauge, Gift, LogOut, Menu, MessageSquareQuote, Settings, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';

const links = [
  { href: '/admin/dashboard', label: 'Dashboard', hint: 'Today at a glance', icon: Gauge },
  { href: '/admin/vehicles', label: 'Vehicles', hint: 'Inventory', icon: CarFront },
  { href: '/admin/deals', label: 'Deals', hint: 'Promotions', icon: Gift },
  { href: '/admin/appointments', label: 'Appointments', hint: 'Booking requests', icon: CalendarDays },
  { href: '/admin/leads', label: 'Leads', hint: 'Customer inquiries', icon: ClipboardList },
  { href: '/admin/reviews', label: 'Reviews', hint: 'Customer voices', icon: MessageSquareQuote },
  { href: '/admin/settings', label: 'Settings', hint: 'Dealership details', icon: Settings },
];

export default function AdminNav({ user }: { user: { name: string; email: string } }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  async function signOut() { setBusy(true); await authClient.signOut(); router.replace('/admin/login'); router.refresh(); }
  return <><div className="admin-sidebar-brand"><span className="brand-mark">SM</span><div><strong>Singh Motors</strong><small>Staff portal</small></div><button className="admin-nav-toggle" type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="admin-navigation" aria-label={open ? 'Close admin navigation' : 'Open admin navigation'}>{open ? <X size={19} /> : <Menu size={19} />}</button></div><nav id="admin-navigation" className={`admin-nav${open ? ' open' : ''}`}>{links.map(({ href, label, hint, icon: Icon }) => { const active = pathname === href || pathname.startsWith(`${href}/`); return <Link className={active ? 'active' : ''} href={href} key={href} onClick={() => setOpen(false)}><Icon size={17}/><span><strong>{label}</strong><small>{hint}</small></span></Link>; })}</nav><div className="admin-sidebar-bottom"><div className="admin-account"><strong>{user.name}</strong><small>{user.email}</small></div><Link href="/"><ExternalLink size={15}/> View public site</Link><button className="admin-logout" type="button" onClick={signOut} disabled={busy}><LogOut size={15}/> {busy ? 'Signing out…' : 'Sign out'}</button></div></>;
}
