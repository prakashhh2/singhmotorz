'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CarFront, ClipboardList, ExternalLink, LogOut, Settings } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';

const links = [
  { href: '/admin/vehicles', label: 'Vehicles', hint: 'Inventory', icon: CarFront },
  { href: '/admin/leads', label: 'Leads', hint: 'Customer inquiries', icon: ClipboardList },
  { href: '/admin/settings', label: 'Settings', hint: 'Dealership details', icon: Settings },
];

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function signOut() { setBusy(true); await authClient.signOut(); router.replace('/admin/login'); router.refresh(); }
  return <><div className="admin-sidebar-brand"><span className="brand-mark">SM</span><div><strong>Singh Motors</strong><small>Staff portal</small></div></div><nav className="admin-nav">{links.map(({ href, label, hint, icon: Icon }) => { const active = pathname === href || pathname.startsWith(`${href}/`); return <Link className={active ? 'active' : ''} href={href} key={href}><Icon size={17}/><span><strong>{label}</strong><small>{hint}</small></span></Link>; })}</nav><div className="admin-sidebar-bottom"><Link href="/"><ExternalLink size={15}/> View public site</Link><button className="admin-logout" type="button" onClick={signOut} disabled={busy}><LogOut size={15}/> {busy ? 'Signing out…' : 'Sign out'}</button></div></>;
}
