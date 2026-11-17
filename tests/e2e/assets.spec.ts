// Favicon set and Open Graph image (05-spec §5.6, 06-design §8.3).
import { expect, test } from '@playwright/test';

const pngSize = (buf: Buffer) => [buf.readUInt32BE(16), buf.readUInt32BE(20)];

test('head links every icon and the manifest', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('link[rel="icon"][href="/favicon.ico"]')).toHaveAttribute(
    'sizes',
    '32x32',
  );
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
    'href',
    '/favicon.svg',
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/apple-touch-icon.png',
  );
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/site.webmanifest');
});

test('icon files exist at their sizes', async ({ request }) => {
  const ico = await (await request.get('/favicon.ico')).body();
  expect(ico.readUInt16LE(2)).toBe(1); // ICO type
  expect(ico.readUInt16LE(4)).toBe(2); // 16 + 32
  expect(pngSize(await (await request.get('/apple-touch-icon.png')).body())).toEqual([180, 180]);
  const manifest = await (await request.get('/site.webmanifest')).json();
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(['192x192', '512x512']);
  for (const icon of manifest.icons) {
    expect((await request.get(icon.src)).ok()).toBe(true);
  }
});

test('og.png is 1200 × 630 and the OG tags point at it', async ({ page, request }) => {
  expect(pngSize(await (await request.get('/og.png')).body())).toEqual([1200, 630]);
  await page.goto('/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    'https://nnorian.github.io/og.png',
  );
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute('content', '1200');
  await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute('content', '630');
});
