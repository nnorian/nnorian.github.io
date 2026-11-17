// Header (05-spec §2.0, M2 acceptance): contact one tap away at 360 px, popover menu, skip link.
import { expect, test } from '@playwright/test';

test.describe('header at 360px', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('email, LinkedIn and GitHub are one tap away and ≥ 44×44', async ({ page }) => {
    await page.goto('/');
    for (const name of [/^Email Ecaterina/, /on LinkedIn/, /on GitHub/]) {
      const link = page.locator('#site-header .contact-links').getByRole('link', { name });
      await expect(link).toBeVisible();
      const box = (await link.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });

  test('menu opens, swaps its label, and closes when a link is followed', async ({ page }) => {
    await page.goto('/');
    const button = page.getByRole('button', { name: 'Menu' });
    await button.click();
    const menu = page.locator('#site-menu');
    await expect(menu).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close menu' })).toBeVisible();
    await menu.getByRole('link', { name: 'Experience' }).click();
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/#experience$/);
  });
});

test('skip link is the first focusable element and targets main', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#main')).toBeFocused();
});

test('focused links are never hidden under the sticky header', async ({ page }) => {
  // reduced motion: no smooth scroll and no skip-link slide while measuring
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const headerBottom = (await page.locator('#site-header').boundingBox())!.height;
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    const box = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      // the skip link is drawn above the header (z-index), tested on its own
      if (!el || el.closest('#site-header') || el.matches('.skip-link')) return null;
      const r = el.getBoundingClientRect();
      return {
        top: r.top,
        height: r.height,
        what: `${el.tagName}.${el.className} ${el.textContent?.trim().slice(0, 30)}`,
      };
    });
    if (box) expect(box.top + box.height, box.what).toBeGreaterThan(headerBottom);
  }
});

for (const width of [375, 1280]) {
  test(`anchor jumps land with the index tab clear of the header at ${width}px`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); // no smooth scroll while measuring
    await page.setViewportSize({ width, height: 800 });
    for (const id of ['achievements', 'about', 'experience', 'writeups', 'projects', 'skills']) {
      await page.goto(`/#${id}`);
      const headerBottom = (await page.locator('#site-header').boundingBox())!.height;
      const tab = (await page.locator(`#${id} .index-tab`).boundingBox())!;
      expect(tab.y, id).toBeGreaterThanOrEqual(headerBottom);
      expect(tab.y, id).toBeLessThanOrEqual(headerBottom + 32);
      // enhancement E1: the targeted tab is filled
      const bg = await page
        .locator(`#${id} .index-tab`)
        .evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(bg, id).toBe('rgb(255, 79, 26)'); // --c-accent, light theme
    }
  });
}
