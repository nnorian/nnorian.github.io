// Contrast check (05-spec §6.3, 06-design §10). Parses src/styles/tokens.css, resolves every
// surface (--bgc, --fg, --fg-muted, --focus) in light and dark, and checks WCAG 2.2 ratios:
// text ≥ 4.5:1, focus ring ≥ 3:1, plus the fixed pairs named in 06 §1.1. Strict: 4.499 fails.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const css = fs
  .readFileSync(path.join(ROOT, 'src/styles/tokens.css'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');

type Vars = Record<string, string>;
const decls = (block: string): Vars =>
  Object.fromEntries(
    [...block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()]),
  );

const blockAfter = (re: RegExp): string => {
  const m = re.exec(css);
  if (!m) throw new Error(`tokens.css: block not found for ${re}`);
  let depth = 0;
  let start = -1;
  for (let i = m.index; i < css.length; i++) {
    if (css[i] === '{') {
      depth++;
      if (start < 0 || depth === 1) start = start < 0 ? i : start;
    } else if (css[i] === '}') {
      depth--;
      if (depth === 0) return css.slice(start + 1, i);
    }
  }
  throw new Error('unbalanced braces');
};

const light = decls(blockAfter(/^:root\s*\{/m));
const dark = { ...light, ...decls(blockAfter(/@media \(prefers-color-scheme: dark\)\s*\{/)) };

const SURFACES = ['s-page', 's-raised', 's-head', 's-hero', 's-card', 's-band'] as const;
const surfaceVars = (name: string) => decls(blockAfter(new RegExp(`^\\.${name}\\s*\\{`, 'm')));

const resolve = (value: string, scope: Vars, seen = new Set<string>()): string => {
  const m = /^var\((--[\w-]+)\)$/.exec(value.trim());
  if (!m) return value.trim();
  const name = m[1]!;
  if (seen.has(name)) throw new Error(`cycle at ${name}`);
  const next = scope[name];
  if (next === undefined) throw new Error(`undefined token ${name}`);
  return resolve(next, scope, new Set([...seen, name]));
};

const hex = (v: string): [number, number, number] => {
  const m = /^#([0-9a-f]{6})$/i.exec(v);
  if (!m) throw new Error(`not a 6-digit hex colour: ${v}`);
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const lum = (c: string) => {
  const [r, g, b] = hex(c).map((x) => {
    const s = x / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

let failures = 0;
const rows: string[] = [];
const check = (theme: string, label: string, fg: string, bg: string, min: number) => {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failures++;
  rows.push(
    `${ok ? 'ok  ' : 'FAIL'} ${theme.padEnd(5)} ${label.padEnd(34)} ${fg} on ${bg}  ${r.toFixed(2)}:1 (min ${min})`,
  );
};

for (const [theme, scope] of [
  ['light', light],
  ['dark', dark],
] as const) {
  for (const s of SURFACES) {
    const local = { ...scope, ...surfaceVars(s) };
    const bg = resolve('var(--bgc)', local);
    check(theme, `.${s} --fg`, resolve('var(--fg)', local), bg, 4.5);
    check(theme, `.${s} --fg-muted`, resolve('var(--fg-muted)', local), bg, 4.5);
    check(theme, `.${s} --focus`, resolve('var(--focus)', local), bg, 3);
  }
  const v = (n: string) => resolve(`var(${n})`, scope);
  check(theme, '--c-on-accent on --c-accent', v('--c-on-accent'), v('--c-accent'), 4.5);
  check(theme, 'link hover (on-accent / accent)', v('--c-on-accent'), v('--c-accent'), 4.5);
  for (const bg of ['--c-bg', '--c-surface']) {
    check(theme, `--c-danger on ${bg}`, v('--c-danger'), v(bg), 4.5);
    check(theme, `--c-ok on ${bg}`, v('--c-ok'), v(bg), 4.5);
    check(theme, `--c-rule on ${bg} (UI)`, v('--c-rule'), v(bg), 3);
  }
  check(theme, 'header border --c-ink on --c-bg', v('--c-ink'), v('--c-bg'), 3);
}

console.log(rows.join('\n'));
console.log(
  `\ncheck-contrast: ${rows.length} pairs, ${failures} failure(s) → ${failures ? 'FAIL' : 'ok'}`,
);
process.exit(failures ? 1 : 0);
