import { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: ['/','/inventory','/inventory/'], disallow: ['/admin','/api/'] }], sitemap: `${siteUrl}/sitemap.xml` };
}
