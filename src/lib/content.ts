// Typed loaders for singleton YAML files (05-spec §4.2). Validated at build; an invalid
// edit throws with the file path and the failing field.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import type { z } from 'astro/zod';
import {
  aboutSchema,
  contactSchema,
  educationSchema,
  heroSchema,
  localesSchema,
  siteSchema,
  skillsSchema,
  terminalSchema,
  uiSchema,
} from './schemas.ts';

const CONTENT_DIR = path.resolve(process.cwd(), 'content');
const cache = new Map<string, unknown>();

export function loadYaml<S extends z.ZodType>(relPath: string, schema: S): z.infer<S> {
  if (cache.has(relPath)) return cache.get(relPath) as z.infer<S>;
  const abs = path.join(CONTENT_DIR, relPath);
  const raw = parse(fs.readFileSync(abs, 'utf8')) as unknown;
  const result = schema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid content in content/${relPath}:\n${issues}`);
  }
  cache.set(relPath, result.data);
  return result.data;
}

export type Locale = string;

export const getLocales = () => loadYaml('locales.yaml', localesSchema);
export const getSite = (l: Locale = 'en') => loadYaml(`${l}/site.yaml`, siteSchema);
export const getUi = (l: Locale = 'en') => loadYaml(`${l}/ui.yaml`, uiSchema);
export const getHero = (l: Locale = 'en') => loadYaml(`${l}/hero.yaml`, heroSchema);
export const getAbout = (l: Locale = 'en') => loadYaml(`${l}/about.yaml`, aboutSchema);
export const getSkills = (l: Locale = 'en') => loadYaml(`${l}/skills.yaml`, skillsSchema);
export const getEducation = (l: Locale = 'en') => loadYaml(`${l}/education.yaml`, educationSchema);
export const getContact = (l: Locale = 'en') => loadYaml(`${l}/contact.yaml`, contactSchema);
export const getTerminal = (l: Locale = 'en') => loadYaml(`${l}/terminal.yaml`, terminalSchema);
