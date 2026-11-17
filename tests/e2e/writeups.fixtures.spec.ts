// M6 acceptance on the fixture build (tests/fixtures/writeups/): cards, post template, code blocks
// without style="", RSS items, notices, prev/next, and the heading lint failing a build.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { expect, test } from '@playwright/test';

test('home shows the fixture posts, featured first', async ({ page }) => {
  await page.goto('/');
  const slips = page.locator('#writeups .slip');
  await expect(slips).toHaveCount(2);
  await expect(slips.first().locator('h3')).toHaveText('Fixture box, SQL injection to admin');
  await expect(slips.first().locator('.slip-meta')).toContainText('min');
});

test('the log gains a latest write-up tile', async ({ page }) => {
  await page.goto('/');
  const tile = page.locator('#achievements .tile[data-type="writeup"]');
  await expect(tile).toHaveCount(1);
  await expect(tile.getByRole('link')).toHaveAttribute('href', '/writeups/fixture-sqli/');
});

test('post page follows the fixed template', async ({ page }) => {
  await page.goto('/writeups/fixture-sqli/');
  await expect(page.locator('h1')).toHaveText('Fixture box, SQL injection to admin');
  await expect(page.locator('.tldr')).toContainText('union SQLi');
  await expect(page.locator('.prose h2')).toHaveText([
    'Summary',
    'Scope',
    'Recon',
    'Exploitation',
    'Impact (CVSS)',
    'Remediation',
    'Lessons',
  ]);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('.notice-line')).toHaveText(
    'Published after the machine retired, per Hack The Box rules.',
  );
  await expect(page.locator('.pager a[rel="prev"]')).toHaveAttribute(
    'href',
    '/writeups/fixture-older/',
  );
});

test('code blocks are highlighted with classes and carry no style attribute', async ({ page }) => {
  await page.goto('/writeups/fixture-sqli/');
  await expect(page.locator('.prose pre .token').first()).toBeAttached();
  expect(await page.locator('.prose pre [style], .prose pre[style]').count()).toBe(0);
});

test('disclosure notice renders when set', async ({ page }) => {
  await page.goto('/writeups/fixture-older/');
  await expect(page.locator('.notice-line')).toContainText('Published after the fix.');
});

test('category pages filter, and an empty category is noindex', async ({ page }) => {
  await page.goto('/writeups/vuln/');
  await expect(page.locator('.slip')).toHaveCount(1);
  await page.goto('/writeups/ai/');
  await expect(page.locator('.slip-empty')).toHaveText('No write-ups in this category yet.');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});

test('RSS has one item per post', async ({ request }) => {
  const xml = await (await request.get('/rss.xml')).text();
  expect(xml.match(/<item>/g)).toHaveLength(2);
});

test('dropping one of the 7 headings fails the build', async () => {
  test.setTimeout(120_000);
  let output = '';
  expect(() => {
    try {
      execFileSync('npx', ['astro', 'build', '--outDir', 'dist-broken'], {
        env: { ...process.env, WRITEUPS_DIR: 'tests/fixtures/writeups-broken' },
        stdio: 'pipe',
      });
    } catch (e) {
      output = String((e as { stdout?: Buffer }).stdout ?? '') + String(e);
      throw e;
    } finally {
      fs.rmSync('dist-broken', { recursive: true, force: true });
    }
  }).toThrow();
  expect(output).toContain('the H2s must be exactly, in order');
});

test.describe('axe', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const path of ['/writeups/', '/writeups/fixture-sqli/']) {
      test(`${colorScheme} ${path}: 0 violations`, async ({ page }) => {
        const { default: AxeBuilder } = await import('@axe-core/playwright');
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
        await page.goto(path);
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      });
    }
  }
});
