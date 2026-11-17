// Generates the favicon set and the Open Graph image (05-spec §5.6, 06-design §8.3).
// Run: npm run gen:assets. Outputs are committed (DEVIATIONS DV-42), so CI needs no browser.
//  - favicon.ico (16 + 32 px), apple-touch-icon.png (180), icon-192.png, icon-512.png,
//    site.webmanifest: from public/favicon.svg with sharp (ships with Astro).
//  - og.png (1200 × 630): rendered by Playwright's Chromium with the self-hosted Unbounded and
//    IBM Plex Mono, so the type matches the site (sharp would substitute a system font).
// Every word comes from content/en/*.yaml. Colours are the literal values 06 §8.3 specifies.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { chromium } from '@playwright/test';
import { parse } from 'yaml';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const yaml = <T>(rel: string) =>
  parse(fs.readFileSync(path.join(ROOT, 'content', rel), 'utf8')) as T;

const site = yaml<{
  person: { name: string; alternateName: string; jobTitle: string };
}>('en/site.yaml');
const hero = yaml<{
  name: string;
  role: string;
  badge: { code: string; name: string; date: string };
}>('en/hero.yaml');
const ui = yaml<Record<string, string>>('en/ui.yaml');
const HOST = 'nnorian.github.io';

// ---------- icons ----------

const svg = fs.readFileSync(path.join(PUBLIC, 'favicon.svg'));
const png = (size: number) =>
  sharp(svg, { density: 72 * (size / 32) * 4 })
    .resize(size, size)
    .png()
    .toBuffer();

/** ICO container holding PNG images (supported by every current browser). */
function ico(images: { size: number; data: Buffer }[]) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4); // planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

const [p16, p32, p180, p192, p512] = await Promise.all([16, 32, 180, 192, 512].map(png));
fs.writeFileSync(
  path.join(PUBLIC, 'favicon.ico'),
  ico([
    { size: 16, data: p16! },
    { size: 32, data: p32! },
  ]),
);
fs.writeFileSync(path.join(PUBLIC, 'apple-touch-icon.png'), p180!);
fs.writeFileSync(path.join(PUBLIC, 'icon-192.png'), p192!);
fs.writeFileSync(path.join(PUBLIC, 'icon-512.png'), p512!);
fs.writeFileSync(
  path.join(PUBLIC, 'site.webmanifest'),
  `${JSON.stringify(
    {
      name: site.person.name,
      short_name: site.person.alternateName,
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
      theme_color: '#131312',
      background_color: '#ff4f1a',
      display: 'browser',
    },
    null,
    2,
  )}\n`,
);

// ---------- OG image ----------

const font = (file: string) => pathToFileURL(path.join(PUBLIC, 'fonts', file)).href;
const sprite = fs.readFileSync(path.join(ROOT, 'src/assets/sigils.svg'), 'utf8');
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const [y, m] = hero.badge.date.split('-').map(Number) as [number, number];
const issued = new Intl.DateTimeFormat('en', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
}).format(new Date(Date.UTC(y, m - 1, 1)));
const rows: [string, string][] = [
  [ui['card.holder']!, hero.name],
  [ui['card.handle']!, site.person.alternateName],
  [ui['card.role']!, hero.role],
  [ui['card.scope']!, ui['card.scope.value']!],
  [ui['card.issued']!, issued],
];

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:U;src:url(${font('unbounded-var-latin.woff2')}) format('woff2');font-weight:500 800}
@font-face{font-family:P;src:url(${font('plex-mono-400-latin.woff2')}) format('woff2');font-weight:400}
@font-face{font-family:P;src:url(${font('plex-mono-600-latin.woff2')}) format('woff2');font-weight:600}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#FF4F1A;color:#131312;font-family:P;position:relative;overflow:hidden}
.left{position:absolute;left:64px;top:64px;bottom:64px;width:576px;display:flex;flex-direction:column}
h1{width:max-content}
.chip{align-self:flex-start;border:2px solid #131312;padding:6px 14px;font:600 22px/1.2 P;letter-spacing:.06em;text-transform:uppercase}
h1{margin-top:40px;font:800 76px/.95 U;letter-spacing:-.015em;text-transform:uppercase}
.host{margin-top:auto;font:600 24px/1 P}
.halo{position:absolute;left:600px;top:35px;width:560px;height:560px;color:#131312}
.card{position:absolute;left:670px;top:150px;width:420px;background:#F6F6F3;border:2px solid #131312;border-radius:14px;
  padding:20px 22px 18px;transform:rotate(-3deg);box-shadow:10px 12px 0 rgb(19 19 18 / .28)}
.cn{position:absolute;top:4px;width:28px;height:28px;color:#131312}.cn--l{left:4px}.cn--r{right:4px;transform:scaleX(-1)}
.slot{width:64px;height:12px;margin:0 auto 12px;border:2px solid #131312;border-radius:8px;background:#FF4F1A}
.title{display:flex;justify-content:space-between;align-items:baseline;padding-bottom:10px;border-bottom:2px dashed #131312}
.title b{font:800 18px/1 U;text-transform:uppercase}.title span{font:400 11px/1 P;letter-spacing:.06em;text-transform:uppercase}
.mid{display:grid;grid-template-columns:112px 1fr;gap:16px;padding:14px 0}
.photo{height:124px;border:2px solid #131312;display:grid;place-items:center;text-align:center;
  background:repeating-linear-gradient(45deg,#131312 0 1px,transparent 1px 7px);font:400 11px/1.3 P;letter-spacing:.06em;text-transform:uppercase}
.photo span{background:#F6F6F3;padding:4px 6px}
.code{margin-top:8px;background:#131312;color:#F6F6F3;text-align:center;font:600 13px/1 P;letter-spacing:.06em;padding:6px 0;text-transform:uppercase}
dl{display:grid;gap:5px}dt{font:400 11px/1.2 P;color:#56564F;letter-spacing:.06em;text-transform:uppercase}dd{font:600 13px/1.2 P}
.foot{display:flex;gap:14px;align-items:center;padding-top:12px;border-top:2px dashed #131312}
.bars{width:150px;height:34px;flex:none;background:repeating-linear-gradient(90deg,#131312 0 2px,transparent 0 3px,#131312 0 4px,transparent 0 7px,#131312 0 10px,transparent 0 11px,#131312 0 12px,transparent 0 15px,#131312 0 16px,transparent 0 18px)}
.foot b{display:block;font:600 13px/1.25 P}.foot span{font:400 11px/1.3 P;color:#56564F;letter-spacing:.06em;text-transform:uppercase}
</style></head><body>
${sprite}
<svg class="halo" aria-hidden="true"><use href="#sigil-halo"/><use href="#sigil-halo-crown"/></svg>
<div class="left">
  <p class="chip">${esc(hero.role)}</p>
  <h1>${esc(hero.name).replace(' ', '<br>')}</h1>
  <p class="host">${HOST}</p>
</div>
<div class="card">
  <svg class="cn cn--l" aria-hidden="true"><use href="#sigil-corner-a"/></svg>
  <svg class="cn cn--r" aria-hidden="true"><use href="#sigil-corner-b"/></svg>
  <div class="slot"></div>
  <div class="title"><b>${esc(ui['card.title']!)}</b><span>${HOST}</span></div>
  <div class="mid">
    <div><div class="photo"><span>${esc(ui['card.photo']!)}</span></div><div class="code">${esc(hero.badge.code)}</div></div>
    <dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  </div>
  <div class="foot"><div class="bars"></div><div><b>${esc(hero.badge.name)}</b><span>${esc(ui['card.issuer']!)}</span></div></div>
</div>
</body></html>`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
const file = path.join(dir, 'og.html');
fs.writeFileSync(file, html);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready);
  const missing = await page.evaluate(() =>
    ['800 20px U', '600 20px P', '400 20px P'].filter((f) => !document.fonts.check(f)),
  );
  if (missing.length) throw new Error(`OG fonts failed to load: ${missing.join(', ')}`);
  // 06 §8.3 asks for 76 px; the longest name line must stay inside the 576 px column, clear of
  // the card, so the size steps down until it fits (DEVIATIONS DV-42).
  const size = await page.evaluate(() => {
    const h1 = document.querySelector('h1')!;
    let px = 76;
    while (h1.scrollWidth > 576 && px > 48) h1.style.fontSize = `${--px}px`;
    return px;
  });
  console.log(`og.png: name at ${size} px`);
  await page.screenshot({ path: path.join(PUBLIC, 'og.png'), type: 'png' });
} finally {
  await browser.close();
  fs.rmSync(dir, { recursive: true, force: true });
}

console.log(
  'gen-assets: favicon.ico, apple-touch-icon.png, icon-192/512.png, site.webmanifest, og.png',
);
