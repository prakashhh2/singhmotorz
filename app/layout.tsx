import type { Metadata } from 'next';
import './globals.css';
import { getPublicSettings } from '@/lib/settings';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.singhmotor.com';

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  const title = settings.seoTitle || 'Singh Motors | Used Cars in Tickfaw, Louisiana';
  const description = settings.seoDescription || 'Shop quality pre-owned vehicles at Singh Motors in Tickfaw, Louisiana.';
  return { title, description, metadataBase: new URL(siteUrl), alternates: { canonical: siteUrl }, robots: { index: true, follow: true }, icons: { icon: '/Glossy Singh Motors Badge Logo.png', shortcut: '/Glossy Singh Motors Badge Logo.png' }, openGraph: { title, description, url: siteUrl, type: 'website', images: [{ url: settings.socialImageUrl || '/Glossy Singh Motors Badge Logo.png', width: 240, height: 140, alt: 'Singh Motors' }] }, twitter: { card: 'summary', title, description } };
}
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
