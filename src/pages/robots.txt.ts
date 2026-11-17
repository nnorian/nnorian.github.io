// robots.txt (05-spec §7): disallow everything until SITE_LAUNCHED=true.
import type { APIRoute } from 'astro';
import { SITE_LAUNCHED, SITE_URL } from '../lib/env.ts';

export const GET: APIRoute = () => {
  const body = SITE_LAUNCHED
    ? `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap-index.xml\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
