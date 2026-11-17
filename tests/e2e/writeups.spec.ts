// M6 acceptance on the real build (05-spec §9): with 0 posts the empty states render and listings
// are noindex; the section and its nav link always exist; RSS is valid with zero items.
import { expect, test } from '@playwright/test';

test('home section and nav link render with the empty state', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#writeups')).toBeVisible();
  await expect(page.locator('#site-header a[href="#writeups"]').first()).toBeAttached();
  await expect(page.locator('#writeups .slip-empty')).toHaveText(
    'First report is in progress. Recon takes as long as it takes.',
  );
  await expect(page.locator('#writeups a[href="/writeups/"]')).toBeVisible();
  const rss = page.locator('#writeups a[href="/rss.xml"]');
  await expect(rss).toHaveAccessibleName('RSS feed');
  await expect(rss).toHaveAccessibleDescription('Subscribe to write-ups via RSS');
});

for (const path of ['/writeups/', '/writeups/htb/', '/writeups/vuln/', '/writeups/ai/']) {
  test(`${path} shows the empty state and is noindex`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveText('Write-ups');
    await expect(page.locator('.slip-empty')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    await expect(page.locator('a[aria-current="page"]')).toHaveCount(1);
  });
}

test('section links in the header point back home off the home page', async ({ page }) => {
  await page.goto('/writeups/');
  await expect(page.locator('.nav-row a').first()).toHaveAttribute('href', '/#achievements');
  await expect(page.locator('.brand')).toHaveAttribute('href', '/');
});

test('RSS parses with zero items', async ({ request }) => {
  const res = await request.get('/rss.xml');
  expect(res.ok()).toBe(true);
  const xml = await res.text();
  expect(xml).toMatch(/^<\?xml/);
  expect(xml).toContain('<channel>');
  expect(xml).not.toContain('<item>');
});
