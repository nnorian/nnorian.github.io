import { expect, test } from '@playwright/test';

// Polish pass (DEVIATIONS DV-51 to DV-57): one drawing per placement, crest draw (E1), 404 slip.

const sigilRefs = (page: import('@playwright/test').Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('svg.sigil')]
      // the halo echo (06 §3.3) and the two clipped halves of a spine (DV-54) are one placement
      .filter((s) => !s.matches('.halo--echo, .spine--bottom'))
      .map((s) => s.querySelector('use')?.getAttribute('href') ?? ''),
  );

for (const path of ['/', '/404.html']) {
  test(`${path}: no sigil drawing repeats`, async ({ page }) => {
    await page.goto(path);
    const refs = await sigilRefs(page);
    expect(refs.length).toBeGreaterThan(0);
    expect(new Set(refs).size, refs.join(', ')).toBe(refs.length);
    for (const r of refs) expect(await page.locator(`symbol${r}`).count(), r).toBe(1);
  });
}

test('E1: a crest below the fold is pending, then drawn once it scrolls in', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  const crest = page.locator('#skills .section-crest');
  await expect(crest).toHaveAttribute('data-draw', 'pending');
  await crest.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 200);
  await expect(crest).not.toHaveAttribute('data-draw');
});

test('E1: reduced motion leaves every crest drawn', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.locator('.section-crest[data-draw]').count()).toBe(0);
});

test('E1: without JS every crest is drawn', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  expect(await page.locator('.section-crest[data-draw]').count()).toBe(0);
  await ctx.close();
});

test('404 slip shows the requested path as text', async ({ page }) => {
  await page.goto('/no/such/<b>path</b>');
  const slip = page.locator('[data-requested-path]');
  await expect(slip).toHaveText('/no/such/%3Cb%3Epath%3C/b%3E');
  expect(await slip.locator('b').count()).toBe(0);
});

test('every sigil is symmetric by construction (mirrored, quartered or diagonal)', async ({
  page,
}) => {
  await page.goto('/');
  const bad = await page.evaluate(() =>
    [...document.querySelectorAll('svg.sprite symbol')]
      .filter((s) => {
        const t = [...s.querySelectorAll(':scope > use')].map(
          (u) => u.getAttribute('transform') ?? '',
        );
        return !t.some((x) => /scale\(-1 1\)|matrix\(0 1 1 0 0 0\)/.test(x));
      })
      .map((s) => s.id),
  );
  expect(bad).toEqual([]);
});
