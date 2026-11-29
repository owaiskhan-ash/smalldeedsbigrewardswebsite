import type { MetadataRoute } from 'next';
import { hadiths } from '@/lib/data';

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://small-deeds.vercel.app';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${BASE}/`, lastModified: now, changeFrequency: 'monthly', priority: 1 },
    { url: `${BASE}/saved/`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    ...hadiths.map((h) => ({
      url: `${BASE}/read/${h.id}/`,
      lastModified: now,
      changeFrequency: 'yearly' as const,
      priority: 0.7,
    })),
  ];
}
