import type { MetadataRoute } from 'next';
import { hadiths } from '@/lib/data';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'monthly', priority: 1 },
    { url: `${SITE_URL}/saved/`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    ...hadiths.map((h) => ({
      url: `${SITE_URL}/read/${h.id}/`,
      lastModified: now,
      changeFrequency: 'yearly' as const,
      priority: 0.7,
    })),
  ];
}
