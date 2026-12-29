// Zod schemas for every content file (05-spec §4.2). Shared by content.config.ts,
// src/lib/content.ts (singletons) and scripts/check-content.ts.
import { z } from 'astro/zod';

/** "YYYY-MM" */
export const ym = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'expected "YYYY-MM"');
const yyyy = z.string().regex(/^\d{4}$/, 'expected "YYYY"');
/** Absolute https URL. Plain z.url() also accepts `javascript:` and `data:`. */
export const url = z.url({ protocol: /^https$/, error: 'expected an https:// URL' });

const link = z.object({ labelKey: z.string(), href: url.nullable() });

export const achievementSchema = z.object({
  id: z.string(),
  type: z.enum(['cert', 'training', 'writeup', 'project', 'ctf', 'cve', 'rank', 'talk']),
  date: ym.nullable(),
  pinned: z.boolean().default(false),
  size: z.enum(['lg', 'md', 'sm']).default('sm'),
  title: z.string(),
  body: z.string().max(400),
  link: link.nullable(),
  // type-specific optional fields used by the 04 §2 templates
  event: z.string().optional(),
  rank: z.string().optional(),
  teams: z.number().optional(),
  cveId: z.string().optional(),
  vulnClass: z.string().optional(), // CVE template: "{vulnClass} in {product}. {body}"
  product: z.string().optional(),
  platform: z.string().optional(),
  terminal: z.object({ name: z.string() }).optional(),
});

export const experienceSchema = z.object({
  id: z.string(),
  role: z.string(),
  org: z.string(),
  start: ym,
  end: ym.nullable(), // null = present
  bullets: z.array(z.string()).min(1).max(4),
  terminal: z.object({ summary: z.string().max(70) }),
});

export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  confirmed: z.boolean(),
  repo: url.nullable(),
  problem: z.string(),
  did: z.string(),
  result: z.string().nullable(),
  stack: z.array(z.string()),
  terminal: z.object({ name: z.string() }),
});

// ---------- singletons ----------

export const localesSchema = z.object({
  default: z.string(),
  enabled: z.array(z.string()).min(1),
  available: z.record(z.string(), z.string()),
});

export const siteSchema = z.object({
  person: z.object({
    name: z.string(),
    alternateName: z.string(),
    jobTitle: z.string(),
    worksFor: z.string().nullable(),
    knowsAbout: z.array(z.string()),
    knowsLanguage: z.array(z.string()),
  }),
  links: z.object({
    email: z.email(),
    linkedin: url,
    github: url,
    githubRepos: url,
  }),
  seo: z.object({
    title: z.string().max(60),
    description: z.string().max(155),
    ogTitle: z.string(),
    ogDescription: z.string(),
    ogImageAlt: z.string(),
    writeupTitleSuffix: z.string(),
    writeupsIndexTitle: z.string(),
    rssTitle: z.string(),
    rssDescription: z.string(),
  }),
  features: z.object({ contactForm: z.boolean(), terminal: z.boolean() }),
  form: z.object({ provider: z.literal('web3forms'), accessKey: z.string().nullable() }),
});

export const uiSchema = z.record(z.string(), z.string());

export const heroSchema = z.object({
  name: z.string(),
  role: z.string(),
  subline: z.string(),
  badge: z.object({
    code: z.string(),
    name: z.string(),
    date: ym,
    achievementId: z.string(),
    verify: z.string(),
    alt: z.string(),
  }),
  typing: z.object({ command: z.string(), output: z.string() }),
  cta: z.object({ primary: z.string() }),
  terminalHint: z.string(),
});

export const aboutSchema = z.object({
  headline: z.string(),
  sub: z.string(),
  body: z.string().refine((b) => b.trim().split(/\s+/).length <= 160, 'body must be ≤ 160 words'),
  cta: z.object({
    label: z.string(),
    href: z.string().regex(/^#[a-z][a-z0-9-]*$/, 'expected an on-page anchor (#section)'),
  }),
});

// No numeric fields anywhere: skills never carry levels (05-spec §2.7).
export const skillsSchema = z.object({
  headline: z.string(),
  sub: z.string(),
  groups: z
    .array(
      z.object({
        title: z.string(),
        wide: z.boolean().default(false), // spans 2 columns at lg (05-spec §2.7)
        items: z.array(z.string()).min(1),
        terminal: z.object({ label: z.string(), items: z.array(z.string()) }),
      }),
    )
    .min(1),
  footer: z.string(),
});

export const educationSchema = z.object({
  headline: z.string(),
  degree: z.string(),
  school: z.string(),
  start: ym,
  endExpected: yyyy,
  expectedLabel: z.string(),
  languages: z.array(z.object({ name: z.string(), level: z.string() })),
});

export const contactSchema = z.object({
  headline: z.string(),
  body: z.string(),
  ctas: z.array(z.object({ key: z.enum(['email', 'linkedin', 'github']), label: z.string() })),
});

export const terminalSchema = z.object({
  chips: z.array(z.string()),
  help: z.string(),
  whoami: z.array(z.string()),
  exitLine: z.string(),
  eggs: z.record(
    z.string(),
    z.object({ lines: z.array(z.string()), action: z.literal('mailto').optional() }),
  ),
  konamiToast: z.string(),
  consoleMessage: z.array(z.string()),
});
