// Content checks (05-spec §4.4). Runs before every build.
//  - Placeholder gate: warns while SITE_LAUNCHED != true, fails the launch build.
//  - Exclusions (02-context): phone, city, relocation/salary wording, emoji, "passionate".
//  - Style warnings (04-content house rules).
//  - Schema validation of every YAML file.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { z } from 'astro/zod';
import * as S from '../src/lib/schemas.ts';
import { hasBlockedNumber, hasBlockedText, hasNumberRules, hasTextRules } from './blocklist.ts';

const ROOT = path.resolve(import.meta.dirname, '..');
const CONTENT = path.join(ROOT, 'content');
const launched = process.env.SITE_LAUNCHED === 'true';

const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });

const files = walk(CONTENT).filter((f) => /\.(ya?ml|mdx?|txt)$/.test(f));
const rel = (f: string) => path.relative(ROOT, f);

const PLACEHOLDER = /\[(METRIC\?|DATE\?|LINK\?|TBC)[^\]]*\]/g;
const EXCLUSIONS: [RegExp, string][] = [
  [/\+373/, 'phone country code'],
  [/relocat|salary|remote-only/i, 'location / salary wording'],
  [/passionate/i, '"passionate"'],
];
// © ® ™ are Extended_Pictographic code points but plain typography, so they are allowed.
const EMOJI = /(?![©®™])\p{Extended_Pictographic}/u;
const STYLE: [RegExp, string][] = [
  [/HackTheBox/, 'write "Hack The Box"'],
  [/DOTNET/, 'write ".NET Core"'],
  [
    /Cyber Security(?! (Intern|Summer School|Center))/,
    'write "cybersecurity" outside official titles',
  ],
];

const placeholders: string[] = [];
const errors: string[] = [];
const warnings: string[] = [];

for (const file of files) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const where = `${rel(file)}:${i + 1}`;
    const code = line.replace(/\s+#\s.*$/, ''); // ignore YAML comments for the style rules
    for (const m of line.matchAll(PLACEHOLDER)) placeholders.push(`${where}  ${m[0]}`);
    for (const [re, what] of EXCLUSIONS) if (re.test(line)) errors.push(`${where}  ${what}`);
    if (EMOJI.test(line)) errors.push(`${where}  emoji`);
    if (hasBlockedNumber(line)) errors.push(`${where}  blocklisted number (phone)`);
    if (hasBlockedText(line)) errors.push(`${where}  blocklisted text (city)`);
    for (const [re, what] of STYLE) if (re.test(code)) warnings.push(`${where}  ${what}`);
  });
}

// Schema validation
const schemas: Record<string, z.ZodType> = {
  'locales.yaml': S.localesSchema,
  'en/site.yaml': S.siteSchema,
  'en/ui.yaml': S.uiSchema,
  'en/hero.yaml': S.heroSchema,
  'en/about.yaml': S.aboutSchema,
  'en/skills.yaml': S.skillsSchema,
  'en/education.yaml': S.educationSchema,
  'en/contact.yaml': S.contactSchema,
  'en/terminal.yaml': S.terminalSchema,
  'en/achievements.yaml': z.array(S.achievementSchema),
  'en/experience.yaml': z.array(S.experienceSchema),
  'en/projects.yaml': z.array(S.projectSchema),
};
for (const [file, schema] of Object.entries(schemas)) {
  const abs = path.join(CONTENT, file);
  if (!fs.existsSync(abs)) {
    errors.push(`content/${file}  missing`);
    continue;
  }
  const res = schema.safeParse(parse(fs.readFileSync(abs, 'utf8')));
  if (!res.success) {
    for (const issue of res.error.issues) {
      errors.push(`content/${file}  ${issue.path.join('.') || '(root)'}: ${issue.message}`);
    }
  }
}

const skipped = [!hasNumberRules && 'phone', !hasTextRules && 'city'].filter(Boolean).join(' and ');
if (skipped) {
  warnings.push(`${skipped} check skipped: set CLEAN_BLOCKLIST or fill .blocklist (gitignored)`);
}

const print = (title: string, list: string[]) => {
  if (list.length === 0) return;
  console.log(`\n${title} (${list.length})`);
  for (const l of list) console.log(`  ${l}`);
};

print('Style warnings', warnings);
print(launched ? 'Placeholders (block launch)' : 'Placeholders (fill before launch)', placeholders);
print('Errors', errors);

const fail = errors.length > 0 || (launched && placeholders.length > 0);
console.log(
  `\ncheck-content: ${errors.length} error(s), ${placeholders.length} placeholder(s), ` +
    `${warnings.length} warning(s)${launched ? ' [SITE_LAUNCHED]' : ''} → ${fail ? 'FAIL' : 'ok'}`,
);
process.exit(fail ? 1 : 0);
