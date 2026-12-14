import { MetadataRoute } from 'next';
import { getPublishedVehicles } from '@/lib/public-vehicles';
import { absoluteUrl } from '@/lib/seo';

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = ['', '/inventory', '/appointments', '/financing', '/about', '/contact', '/privacy', '/terms'].map((path) => ({
    url: absoluteUrl(path || '/'),
    changeFrequency: path === '/inventory' ? 'daily' : 'monthly',
    priority: path === '' ? 1 : 0.7,
  }));
  const vehicles = await getPublishedVehicles().catch((error) => {
    console.error('Sitemap inventory load failed:', error instanceof Error ? error.message : 'unknown error');
    return [];
  });
  const vehicleRoutes: MetadataRoute.Sitemap = vehicles.map((vehicle) => {
    const lastModified = vehicle.updatedAt || vehicle.createdAt;
    return {
      url: absoluteUrl(`/inventory/${encodeURIComponent(vehicle.slug)}`),
      ...(lastModified ? { lastModified: new Date(lastModified) } : {}),
      changeFrequency: 'weekly',
      priority: vehicle.status === 'Available' ? 0.8 : 0.6,
      ...(vehicle.image ? { images: [vehicle.image] } : {}),
    };
  });
  // The public projection contains Available and Pending inventory only;
  // sold, draft, hidden, and private vehicles are intentionally excluded.
  return [...staticRoutes, ...vehicleRoutes];
}
