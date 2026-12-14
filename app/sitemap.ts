import type { MetadataRoute } from 'next'
import { listOpportunities } from '@/lib/data/store'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_APP_URL || 'http://127.0.0.1:4790'
  const staticPaths = [
    '', '/opportunities', '/categories', '/locations', '/how-it-works', '/pricing',
    '/sample-intelligence-report', '/bid-support',
    '/about', '/contact', '/learn', '/faq', '/trust', '/privacy', '/terms', '/refunds', '/disclaimer',
    '/login', '/register',
  ]
  return [
    ...staticPaths.map((path) => ({ url: base + path, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: path === '' ? 1 : 0.7 })),
    ...(await listOpportunities()).map((o) => ({
      url: `${base}/opportunities/${o.slug}`,
      lastModified: o.lastCheckedAt ? new Date(o.lastCheckedAt) : new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.6,
    })),
  ]
}
