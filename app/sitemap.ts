import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteUrl}/`, priority: 1, changeFrequency: 'monthly' },
    { url: `${siteUrl}/menu`, priority: 0.9, changeFrequency: 'monthly' },
    { url: `${siteUrl}/story`, priority: 0.7, changeFrequency: 'yearly' },
    { url: `${siteUrl}/visit`, priority: 0.7, changeFrequency: 'yearly' },
    { url: `${siteUrl}/order`, priority: 0.6, changeFrequency: 'monthly' },
  ];
}
