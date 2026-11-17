// Achievement log view model (05-spec §2.2, 04-content §2). Shared by the log section and,
// later, the terminal endpoint. Pure data: no markup, all strings from content.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { getCollection, type CollectionEntry } from 'astro:content';
import { getProjects } from './projects.ts';
import { getHero, getUi } from './content.ts';
import { isoMonth, monthYear } from './dates.ts';
import { getPosts, postHref } from './writeups.ts';
import { t } from './i18n.ts';

export const LOG_TYPES = [
  'cert',
  'training',
  'writeup',
  'project',
  'ctf',
  'cve',
  'rank',
  'talk',
] as const;
export type LogType = (typeof LOG_TYPES)[number];

export const TYPE_ICON: Record<LogType, string> = {
  cert: 'certificate',
  training: 'school',
  writeup: 'file-text',
  project: 'code',
  ctf: 'flag',
  cve: 'bug',
  rank: 'trophy',
  talk: 'microphone',
};

export interface LogLink {
  label: string;
  href: string;
  external: boolean;
}

export interface LogTile {
  id: string;
  type: LogType;
  pinned: boolean;
  size: 'lg' | 'md' | 'sm';
  kind: string; // "Certification" (uppercased in CSS)
  detail: string | null; // "July 2026", or the platform for rank tiles; null → type only
  datetime: string | null; // machine date for <time>, when detail is a date
  title: string;
  body: string;
  link: LogLink | null;
  badge: string | null; // credential code on the pinned ticket's foot ("HTB CWES")
}

const isExternal = (href: string) => /^https?:\/\//.test(href);

function labelFor(d: CollectionEntry<'achievements'>['data'], locale: string) {
  const kind = t(`log.type.${d.type}`, undefined, locale);
  // Rank tiles carry the platform instead of a date (04 §2 templates).
  if (d.type === 'rank') return { kind, detail: d.platform ?? null, datetime: null };
  return { kind, detail: d.date ? monthYear(d.date, locale) : null, datetime: d.date };
}

function textFor(d: CollectionEntry<'achievements'>['data'], locale: string) {
  switch (d.type) {
    case 'ctf':
      return {
        title: d.event ?? d.title,
        body:
          d.rank && d.teams !== undefined
            ? t('log.ctf.body', { rank: d.rank, teams: d.teams, line: d.body }, locale)
            : d.body,
      };
    case 'cve':
      return {
        title: d.cveId ?? d.title,
        body:
          d.vulnClass && d.product
            ? t(
                'log.cve.body',
                { vulnClass: d.vulnClass, product: d.product, impact: d.body },
                locale,
              )
            : d.body,
      };
    case 'talk':
      return {
        title: d.title,
        body: d.event ? t('log.talk.body', { event: d.event, line: d.body }, locale) : d.body,
      };
    default:
      return { title: d.title, body: d.body };
  }
}

// getCollection() does not keep file order, and the log is ordered by the file (O17).
function fileOrder(): Map<string, number> {
  const file = process.env.ACHIEVEMENTS_FILE ?? 'content/en/achievements.yaml';
  const raw = parse(fs.readFileSync(path.resolve(process.cwd(), file), 'utf8')) as { id: string }[];
  return new Map(raw.map((e, i) => [e.id, i]));
}

export async function getLogTiles(locale = 'en'): Promise<LogTile[]> {
  const order = fileOrder();
  const { badge } = getHero(locale);
  const entries = (await getCollection('achievements')).sort(
    (a, b) => (order.get(a.data.id) ?? 0) - (order.get(b.data.id) ?? 0),
  );
  const fromFile: LogTile[] = entries.map(({ data: d }) => ({
    id: d.id,
    type: d.type,
    pinned: d.pinned,
    size: d.size,
    ...labelFor(d, locale),
    ...textFor(d, locale),
    badge: d.id === badge.achievementId ? badge.code : null,
    link:
      d.link?.href != null
        ? {
            label: t(d.link.labelKey, undefined, locale),
            href: d.link.href,
            external: isExternal(d.link.href),
          }
        : null,
  }));

  // 1. pinned (CWES)  2. everything else in file order (new items go at the top of the file)
  const tiles = [...fromFile.filter((x) => x.pinned), ...fromFile.filter((x) => !x.pinned)];

  // 3. latest write-up, once one is published.
  const [latest] = await getPosts(locale);
  if (latest) {
    const ym = isoMonth(latest.data.date);
    tiles.push({
      id: `writeup-${latest.slug}`,
      type: 'writeup',
      pinned: false,
      size: 'sm',
      kind: t('log.type.writeup', undefined, locale),
      detail: monthYear(ym, locale),
      datetime: ym,
      badge: null,
      title: latest.data.title,
      body: latest.data.summary,
      link: {
        label: t('log.link.writeup', undefined, locale),
        href: postHref(latest.slug),
        external: false,
      },
    });
  }

  // 4. GitHub, only when at least one project is confirmed.
  const projects = await getProjects();
  if (projects.length > 0) {
    tiles.push({
      id: 'github',
      type: 'project',
      pinned: false,
      size: 'sm',
      kind: t('log.type.project', undefined, locale),
      detail: null,
      datetime: null,
      badge: null,
      title: t('log.github.title', undefined, locale),
      body: t('log.github.body', undefined, locale),
      link: {
        label: t('log.link.projects', undefined, locale),
        href: '#projects',
        external: false,
      },
    });
  }
  return tiles;
}

/** Filter chips: a type gets a chip only if it has a `log.filter.{type}` key and ≥ 1 tile. */
export function getLogFilters(tiles: LogTile[], locale = 'en') {
  const ui = new Set(Object.keys(getUi(locale)));
  return LOG_TYPES.filter(
    (type) => ui.has(`log.filter.${type}`) && tiles.some((x) => x.type === type),
  ).map((type) => ({ type, label: t(`log.filter.${type}`, undefined, locale) }));
}
