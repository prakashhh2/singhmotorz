import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Singh Motors | Quality pre-owned vehicles',
  description: 'Explore a focused selection of quality pre-owned vehicles from Singh Motors.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  openGraph: {
    title: 'Singh Motors | Quality pre-owned vehicles',
    description: 'Quality vehicles. Clear answers. Find your next car with Singh Motors.',
    type: 'website',
    images: [{ url: '/singh-motors-logo.svg', width: 240, height: 116, alt: 'Singh Motors' }],
  },
  twitter: { card: 'summary', title: 'Singh Motors', description: 'Quality vehicles. Clear answers.' },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
