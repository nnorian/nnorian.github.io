// Content collections (05-spec §4.2). An invalid edit fails `astro check` / `astro build`
// with the file and field named.
import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { achievementSchema, experienceSchema, projectSchema } from './lib/schemas.ts';

const achievements = defineCollection({
  loader: file('content/en/achievements.yaml'),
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

// Write-ups collection (glob over content/writeups/) is added in M6 with the first post;
// an empty glob loader only produces a build warning (05-spec §4.2 schema is kept there).

export const collections = { achievements, experience, projects };
