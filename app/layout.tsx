import type { Metadata } from 'next';
// @ts-expect-error: Next.js loads global CSS; this environment lacks the CSS side-effect declaration.
import './globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  title: 'Singh Motors | Quality pre-owned vehicles',
  description: 'Explore a focused selection of quality pre-owned vehicles from Singh Motors.',
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  icons: { icon: '/Glossy Singh Motors Badge Logo.png', shortcut: '/Glossy Singh Motors Badge Logo.png' },
  openGraph: {
    title: 'Singh Motors | Quality pre-owned vehicles',
    description: 'Quality vehicles. Clear answers. Find your next car with Singh Motors.',
    type: 'website',
    images: [{ url: '/Glossy Singh Motors Badge Logo.png', width: 240, height: 140, alt: 'Singh Motors' }],
  },
  twitter: { card: 'summary', title: 'Singh Motors', description: 'Quality vehicles. Clear answers.' },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
