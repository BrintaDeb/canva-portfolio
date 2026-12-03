import type { APIRoute } from 'astro'
import { SITE_PROFILE } from '../data/portfolio'

export const GET: APIRoute = ({ site }) => {
  const origin = (site?.origin || SITE_PROFILE.baseUrl).replace(/\/$/, '')
  const today = new Date().toISOString().split('T')[0]

  const routes = [
    { path: '/', priority: '1.0', changefreq: 'weekly' },
    { path: '/work', priority: '0.9', changefreq: 'weekly' },
    { path: '/about', priority: '0.8', changefreq: 'monthly' },
  ]

  const urlsXml = routes
    .map(
      (route) => `  <url>
    <loc>${origin}${route.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`
    )
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>
`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  })
}
