// M3 acceptance (05-spec §9) + 06-design §10 checks for the hero.
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const inViewport = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  const vp = page.viewportSize()!;
  return !!box && box.y >= 0 && box.y + box.height <= vp.height && box.width > 0;
};

test.describe('hero at 360×640', () => {
  test.use({ viewport: { width: 360, height: 640 } });

  test('H1, role tag, subline and card stub are visible without scrolling', async ({ page }) => {
    await page.goto('/');
    for (const sel of ['#hero h1', '#hero .role-tag', '#hero .subline', '.pass-card .stub']) {
      expect(await inViewport(page, sel), sel).toBe(true);
    }
  });
});

test.describe('no horizontal scroll', () => {
  for (const width of [320, 375, 768, 1024, 1280, 1920]) {
    test(`at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

const ANIMATED = ['.pass-card', '.pass-halo .halo:not(.halo--echo)', '.typed .ch', '.caret'];

const animationNames = (page: Page) =>
  page.evaluate(
    (sels) =>
      sels.map((s) => {
        const el = document.querySelector(s);
        return [s, el ? getComputedStyle(el).animationName : 'missing'];
      }),
    ANIMATED,
  );

test.describe('motion', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('animations run by default', async ({ page }) => {
    await page.goto('/');
    for (const [sel, name] of await animationNames(page)) expect(name, sel).not.toBe('none');
  });

  test('prefers-reduced-motion → animation-name: none everywhere', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    for (const [sel, name] of await animationNames(page)) expect(name, sel).toBe('none');
  });

  test('footer toggle (data-motion="off") → animation-name: none', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Pause animations' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
    for (const [sel, name] of await animationNames(page)) expect(name, sel).toBe('none');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'off');
    await expect(page.getByRole('button', { name: 'Resume animations' })).toBeVisible();
  });

  test('only .pass-card and .stamp are rotated', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const rotated = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        // sprite definitions never render; their diagonal reflections are not rotations
        .filter((el) => !el.closest('.sprite'))
        .filter((el) => {
          const tr = getComputedStyle(el).transform;
          if (!tr || tr === 'none') return false;
          const m = tr.match(/matrix\(([^)]+)\)/);
          if (!m) return false;
          const [, b, c] = m[1]!.split(',').map(Number);
          return Math.abs(b!) > 1e-6 || Math.abs(c!) > 1e-6;
        })
        .map((el) => el.className.toString()),
    );
    for (const cls of rotated) expect(cls).toMatch(/\b(pass-card|stamp)\b/);
  });
});

test.describe('content rules', () => {
  test('verify link to the HTB badge and the stamp appear (L1)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.verify')).toHaveCount(1);
    await expect(page.locator('.verify')).toHaveAttribute(
      'href',
      /^https:\/\/academy\.hackthebox\.com\/achievement\/badge\//,
    );
    await expect(page.locator('#hero .stamp')).toHaveCount(1);
  });

  test('pass card exposes the badge, not the duplicated person rows', async ({ page }) => {
    await page.goto('/');
    const card = page.getByRole('complementary', { name: 'HTB CWES' });
    await expect(card).toBeVisible();
    const snapshot = await card.ariaSnapshot();
    expect(snapshot).toContain('Certified Web Exploitation Specialist');
    expect(snapshot).toContain('July 2026');
    expect(snapshot).not.toContain('Holder');
  });

  test('LCP element is text, not an image', async ({ page }) => {
    await page.goto('/');
    const tag = await page.evaluate(
      () =>
        new Promise<string>((resolve) => {
          new PerformanceObserver((list) => {
            const entries = list.getEntries() as (PerformanceEntry & { element?: Element })[];
            resolve(entries.at(-1)?.element?.tagName ?? 'none');
          }).observe({ type: 'largest-contentful-paint', buffered: true });
        }),
    );
    expect(['IMG', 'IMAGE', 'VIDEO', 'none']).not.toContain(tag);
  });

  test('works with JavaScript off', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('#hero h1')).toHaveText('Ecaterina Kushnirenko');
    await expect(page.locator('.pass-card')).toBeVisible();
    await ctx.close();
  });
});

test.describe('axe', () => {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const width of [375, 1280]) {
      test(`${colorScheme} ${width}px: 0 violations`, async ({ page }) => {
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/');
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      });
    }
  }
});
