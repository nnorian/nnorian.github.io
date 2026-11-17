// Feature flags readable from astro.config.mjs (plain Node, no astro:content). The contact form
// is on when site.yaml says so; CONTACT_FORM=true|false overrides it (fixture/test builds).
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

export function contactFormEnabled(locale = 'en'): boolean {
  const env = process.env.CONTACT_FORM;
  if (env === 'true' || env === 'false') return env === 'true';
  const site = parse(
    fs.readFileSync(path.resolve(process.cwd(), 'content', locale, 'site.yaml'), 'utf8'),
  ) as { features?: { contactForm?: boolean } };
  return site.features?.contactForm === true;
}
