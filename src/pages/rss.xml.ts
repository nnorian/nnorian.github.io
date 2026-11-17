// RSS feed of published write-ups (05-spec §7): newest first, drafts excluded, full summary.
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getSite } from '../lib/content.ts';
import { getPosts, postHref } from '../lib/writeups.ts';

export async function GET(context: APIContext) {
  const { seo } = getSite('en');
  const posts = await getPosts('en');
  return rss({
    title: seo.rssTitle,
    description: seo.rssDescription,
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.summary,
      pubDate: p.data.date,
      link: postHref(p.slug),
      categories: p.data.tags,
    })),
  });
}
