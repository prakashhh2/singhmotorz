import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.singhmotor.com';
  return ['', '/inventory', '/appointments', '/financing', '/about', '/contact', '/privacy', '/terms'].map((path) => ({ url: `${base}${path}`, lastModified: new Date(), changeFrequency: path === '/inventory' ? 'daily' : 'monthly', priority: path === '' ? 1 : 0.7 }));
}
