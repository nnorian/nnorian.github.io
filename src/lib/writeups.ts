// Write-ups view model (05-spec §2.5). Published = non-draft posts of one locale, newest first.
// Build-time lints: the 7 H2s in their fixed order, and an impact hook of ≤ 25 words.
import { getCollection, type CollectionEntry } from 'astro:content';
import { t } from './i18n.ts';
import { hasPostFiles, WRITEUPS_DIR } from './writeups-fs.ts';

export const CATEGORIES = ['htb', 'vuln', 'ai'] as const;
export type Category = (typeof CATEGORIES)[number];

export const HEADING_KEYS = [
  'post.h.summary',
  'post.h.scope',
  'post.h.recon',
  'post.h.exploitation',
  'post.h.impact',
  'post.h.remediation',
  'post.h.lessons',
] as const;

export interface Post {
  slug: string;
  entry: CollectionEntry<'writeups'>;
  data: CollectionEntry<'writeups'>['data'];
  readingTime: number;
}

const stripCode = (body: string) => body.replace(/^(```|~~~)[\s\S]*?^\1/gm, '');

function lint(entry: CollectionEntry<'writeups'>, locale: string) {
  const where = `${WRITEUPS_DIR}/${entry.id}`;
  const body = stripCode(entry.body ?? '');
  const found = [...body.matchAll(/^##\s+(.+?)\s*#*\s*$/gm)].map((m) => m[1]);
  const expected = HEADING_KEYS.map((k) => t(k, undefined, locale));
  if (found.join('\n') !== expected.join('\n')) {
    throw new Error(
      `${where}: the H2s must be exactly, in order: ${expected.join(' · ')}\n  found: ${
        found.join(' · ') || '(none)'
      }`,
    );
  }
  const words = entry.data.summary.trim().split(/\s+/).length;
  if (words > 25) throw new Error(`${where}: summary is ${words} words; keep it ≤ 25`);
}

/** ⌈words ÷ 200⌉ over the prose (imports, JSX tags and code fences excluded). */
function readingTime(body: string) {
  const prose = stripCode(body)
    .replace(/^(import|export)\s.*$/gm, '')
    .replace(/<[^>]+>/g, ' ');
  const words = prose.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return Math.max(1, Math.ceil(words / 200));
}

export async function getPosts(locale = 'en'): Promise<Post[]> {
  // getCollection() warns on an empty collection; with no post files there is nothing to read.
  if (!hasPostFiles()) return [];
  const entries = await getCollection(
    'writeups',
    (e) => !e.data.draft && e.id.startsWith(`${locale}/`),
  );
  return entries
    .map((entry) => {
      lint(entry, locale);
      return {
        slug: entry.id.slice(locale.length + 1),
        entry,
        data: entry.data,
        readingTime: readingTime(entry.body ?? ''),
      };
    })
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** Home section: featured first, then newest; at most 3 (05 §2.5). */
export async function getHomePosts(locale = 'en') {
  const posts = await getPosts(locale);
  return [...posts.filter((p) => p.data.featured), ...posts.filter((p) => !p.data.featured)].slice(
    0,
    3,
  );
}

export const postHref = (slug: string) => `/writeups/${slug}/`;
export const categoryHref = (c: Category | 'all') =>
  c === 'all' ? '/writeups/' : `/writeups/${c}/`;
