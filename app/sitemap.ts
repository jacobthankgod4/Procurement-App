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
  const opportunities = await listOpportunities()
  const categories = [...new Set(opportunities.map((o) => o.category))]
  const countries = [...new Set(opportunities.map((o) => o.country))]
  const states = [...new Set(opportunities.filter((o) => o.country === 'NG' && o.state).map((o) => o.state as string))]
  return [
    ...staticPaths.map((path) => ({ url: base + path, lastModified: new Date(), changeFrequency: 'weekly' as const, priority: path === '' ? 1 : 0.7 })),
    ...['/learn/bpp-registration', '/learn/nocop', '/learn/find-opportunities', '/learn/bid-security-tender-fee'].map((path) => ({
      url: base + path,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    ...categories.map((category) => ({
      url: `${base}/categories/${category}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    ...countries.map((code) => ({
      url: `${base}/locations/country/${code}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    ...states.map((state) => ({
      url: `${base}/locations/state/${state.toLowerCase().replace(/\s+/g, '-')}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    ...(opportunities).map((o) => ({
      url: `${base}/opportunities/${o.slug}`,
      lastModified: o.lastCheckedAt ? new Date(o.lastCheckedAt) : new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.6,
    })),
  ]
}
