// Content collections (05-spec §4.2). An invalid edit fails `astro check` / `astro build`
// with the file and field named.
import { defineCollection } from 'astro:content';
import { file, glob, type Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import { achievementSchema, experienceSchema, projectSchema } from './lib/schemas.ts';
import { hasPostFiles, WRITEUPS_DIR } from './lib/writeups-fs.ts';

// ACHIEVEMENTS_FILE lets the e2e fixture build swap in tests/fixtures/achievements.yaml
// (05-spec M4: a new tile type must render without code changes).
const achievements = defineCollection({
  loader: file(process.env.ACHIEVEMENTS_FILE ?? 'content/en/achievements.yaml'),
  schema: achievementSchema,
});

const experience = defineCollection({
  loader: file('content/en/experience.yaml'),
  schema: experienceSchema,
});

const projects = defineCollection({
  loader: file('content/en/projects.yaml'),
  schema: projectSchema,
});

// Write-ups (05-spec §2.5, §4.2). id = "en/slug". Files starting with "_" (the template) are
// skipped.
// glob() warns on every build while the folder is empty; with 0 posts the collection is simply
// cleared (the empty states in 05 §2.5 cover it).
function writeupsLoader(): Loader {
  const inner = glob({ pattern: '**/[^_]*.{md,mdx}', base: WRITEUPS_DIR });
  return {
    name: 'writeups-loader',
    load: async (ctx) => {
      if (!hasPostFiles()) {
        ctx.store.clear();
        return;
      }
      await inner.load(ctx);
    },
  };
}

const writeups = defineCollection({
  loader: writeupsLoader(),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().max(70),
        date: z.coerce.date(),
        updated: z.coerce.date().optional(),
        category: z.enum(['htb', 'vuln', 'ai']),
        tags: z.array(z.string()).max(6),
        summary: z.string().max(200), // impact hook; ≤ 25 words enforced in src/lib/writeups.ts
        tldr: z.string().max(155), // attack chain; also the meta description
        cvss: z.object({ score: z.number().min(0).max(10), vector: z.string() }).optional(),
        disclosure: z
          .object({ date: z.coerce.date(), status: z.enum(['with-permission', 'after-fix']) })
          .optional(),
        featured: z.boolean().default(false),
        draft: z.boolean().default(false),
        cover: image().optional(),
        coverAlt: z.string().optional(),
      })
      .refine((d) => !d.cover || d.coverAlt, { message: 'coverAlt required with cover' }),
});

export const collections = { achievements, experience, projects, writeups };
