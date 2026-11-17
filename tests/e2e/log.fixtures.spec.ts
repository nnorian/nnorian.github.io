// Fixture build (tests/fixtures/achievements.yaml): new tile types render from data alone,
// and the CWES verification link turns on the verify link, stamp and .verified (L1).
import { expect, test } from '@playwright/test';

const tile = (page: import('@playwright/test').Page, title: string) =>
  page.locator('#achievements .tile', { has: page.locator('h3', { hasText: title }) });

test('CTF, CVE, rank and talk templates render without code changes', async ({ page }) => {
  await page.goto('/');

  const ctf = tile(page, 'Fixture CTF 2026');
  await expect(ctf.locator('.tile-label')).toHaveText(/CTF\s*·\s*October 2026/);
  await expect(ctf.locator('.tile-body')).toHaveText(
    'Placed 3rd of 120. First blood on the SSRF chain.',
  );

  const cve = tile(page, 'CVE-2026-00000');
  await expect(cve.locator('.tile-body')).toHaveText(
    'IDOR in Example CMS. Any user could read any invoice.',
  );
  await expect(cve.getByRole('link', { name: /Read the advisory/ })).toHaveAttribute(
    'target',
    '_blank',
  );

  const rank = tile(page, 'Hacker');
  await expect(rank.locator('.tile-label')).toHaveText(/Rank\s*·\s*Hack The Box/);
  await expect(rank.getByRole('link', { name: /View profile/ })).toBeVisible();

  const talk = tile(page, 'Fixture talk');
  await expect(talk.locator('.tile-body')).toHaveText('Fixture Con. Prompt injection in practice.');
});

test('order: pinned first, then file order', async ({ page }) => {
  await page.goto('/');
  const types = await page
    .locator('#achievements .tile')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-type')));
  expect(types).toEqual([
    'cert',
    'ctf',
    'cve',
    'rank',
    'talk',
    'training',
    'training',
    'training',
    'training',
    'writeup', // latest write-up (fixture post), before GitHub
    'project',
  ]);
});

test('types without a log.filter key get no chip and show under All only', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#achievements .chips label')).toHaveText([
    'All',
    'Certs',
    'Training',
    'Write-ups',
    'Projects',
  ]);
  await page.locator('#achievements label', { hasText: 'Certs' }).click();
  await expect(tile(page, 'Fixture CTF 2026')).toBeHidden();
});

test('CWES link set → verify link and stamp appear (L1)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await expect(page.locator('#hero .verify')).toHaveAttribute('href', 'https://example.com/verify');
  await expect(page.locator('#hero .stamp')).toHaveText('Verified');
  await expect(tile(page, 'CWES').getByRole('link', { name: /Verify credential/ })).toBeVisible();
});
