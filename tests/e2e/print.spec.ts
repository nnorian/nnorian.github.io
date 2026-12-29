// Print stylesheet (05-spec §5.3, 06-design §6): the home page prints as a clean CV.
import { expect, test } from '@playwright/test';

for (const colorScheme of ['light', 'dark'] as const) {
  test(`prints black on white with no chrome (${colorScheme} preference)`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('/');
    await page.emulateMedia({ media: 'print', colorScheme });
    for (const sel of ['#site-header', '.hero-card', '.hero-actions', '.chips', '.sigil']) {
      await expect(page.locator(sel).first(), sel).toBeHidden();
    }
    await expect(page.locator('.print-contact')).toBeVisible();
    await expect(page.locator('.print-contact')).toContainText('kushnirenkoecaterina@gmail.com');
    const colours = await page.evaluate(() => {
      const hero = getComputedStyle(document.querySelector('#hero')!);
      const band = getComputedStyle(document.querySelector('#contact')!);
      return [hero.backgroundColor, hero.color, band.backgroundColor, band.color];
    });
    expect(colours).toEqual([
      'rgb(255, 255, 255)',
      'rgb(0, 0, 0)',
      'rgb(255, 255, 255)',
      'rgb(0, 0, 0)',
    ]);
    const rotated = await page.evaluate(
      () =>
        [...document.querySelectorAll('*')].filter((el) => {
          const t = getComputedStyle(el).transform;
          // sprite definitions never render; their diagonal reflections are not rotations
          if (el.closest('.sprite')) return false;
          if (t === 'none' || el.checkVisibility?.() === false) return false;
          const [a, b] = t.slice(7, -1).split(',').map(Number);
          const angle = Math.abs(Math.atan2(b!, a!));
          // mirror flips (sigil halves) are not rotations
          return angle > 0.001 && Math.abs(angle - Math.PI) > 0.001;
        }).length,
    );
    expect(rotated).toBe(0);
  });
}

test('the CV fits in at most 5 A4 pages', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'page.pdf is Chromium only');
  await page.goto('/');
  const pdf = await page.pdf({ format: 'A4' });
  const pages = pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? [];
  expect(pages.length).toBeLessThanOrEqual(5);
});
