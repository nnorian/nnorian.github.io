// Writes public/.well-known/security.txt (RFC 9116, 05-spec §5.7). Runs before every build, so
// `Expires` is always one year after the build date. The output is gitignored.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { SITE_URL } from '../src/lib/env.ts';
import { siteSchema } from '../src/lib/schemas.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const site = siteSchema.parse(
  parse(fs.readFileSync(path.join(ROOT, 'content/en/site.yaml'), 'utf8')),
);

const expires = new Date();
expires.setUTCFullYear(expires.getUTCFullYear() + 1);

const out = path.join(ROOT, 'public/.well-known/security.txt');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(
  out,
  [
    `Contact: mailto:${site.links.email}`,
    `Expires: ${expires.toISOString()}`,
    'Preferred-Languages: en',
    `Canonical: ${SITE_URL}/.well-known/security.txt`,
    '',
  ].join('\n'),
);
console.log(`gen-security-txt: wrote ${path.relative(ROOT, out)}`);
