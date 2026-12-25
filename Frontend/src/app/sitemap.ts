import type { MetadataRoute } from 'next';
import { FALLBACK_AGENTS } from '@/features/agents';
import { FALLBACK_PROPERTIES } from '@/features/properties';
import { env } from '@/shared/config/env';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    '',
    '/properties',
    '/agents',
    '/services',
    '/blog',
    '/about',
    '/contact',
    '/privacy-policy',
    '/terms-and-conditions',
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1 : 0.8,
  }));

  let propertySlugs = FALLBACK_PROPERTIES.map((p) => p.slug);
  let agentSlugs = FALLBACK_AGENTS.map((a) => a.slug);

  try {
    const [propRes, agentRes] = await Promise.all([
      fetch(`${env.apiUrl.replace(/\/$/, '')}/properties?limit=100`, { cache: 'no-store' }),
      fetch(`${env.apiUrl.replace(/\/$/, '')}/agents`, { cache: 'no-store' }),
    ]);
    if (propRes.ok) {
      const json = (await propRes.json()) as {
        success: boolean;
        data?: { items: { slug: string }[] };
      };
      if (json.success && json.data?.items.length) {
        propertySlugs = json.data.items.map((p) => p.slug);
      }
    }
    if (agentRes.ok) {
      const json = (await agentRes.json()) as { success: boolean; data?: { slug: string }[] };
      if (json.success && json.data?.length) {
        agentSlugs = json.data.map((a) => a.slug);
      }
    }
  } catch {
    // Use fallback slugs when backend is offline during static build
  }

  return [
    ...staticRoutes,
    ...propertySlugs.map((slug) => ({
      url: `${SITE_URL}/properties/${slug}`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.9,
    })),
    ...agentSlugs.map((slug) => ({
      url: `${SITE_URL}/agents/${slug}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ];
}
