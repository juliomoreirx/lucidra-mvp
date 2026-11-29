import type { APIRoute } from 'astro';
import { isIndexingAllowed, resolveSiteUrl } from '../config/brand';

export const GET: APIRoute = ({ site }) => {
  const appEnv = process.env.PUBLIC_APP_ENV ?? 'development';
  const allowIndexing = isIndexingAllowed(appEnv, process.env.PUBLIC_ALLOW_INDEXING);
  const siteUrl = resolveSiteUrl(site, process.env.PUBLIC_SITE_URL ?? process.env.SITE_URL);

  const body = allowIndexing
    ? `User-agent: *\nAllow: /\nDisallow: /*?*\n\nSitemap: ${siteUrl}/sitemap-index.xml\n`
    : `User-agent: *\nDisallow: /\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
