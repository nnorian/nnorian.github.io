// M7 acceptance on the real build (05-spec §9): contact block, form flag off, 404.
import { expect, test } from '@playwright/test';

test('contact CTAs in order: Email, LinkedIn, GitHub', async ({ page }) => {
  await page.goto('/');
  const contact = page.locator('#contact');
  await expect(contact.getByRole('heading', { level: 2 })).toHaveText("Let's talk");
  const ctas = contact.locator('.ctas > li');
  await expect(ctas).toHaveCount(3);
  await expect(ctas.nth(0).getByRole('link')).toHaveAttribute(
    'href',
    'mailto:kushnirenkoecaterina@gmail.com',
  );
  await expect(ctas.nth(1).getByRole('link')).toHaveAccessibleName(
    'Connect on LinkedIn (opens in a new tab)',
  );
  await expect(ctas.nth(2).getByRole('link')).toHaveAccessibleName(
    'Browse my GitHub (opens in a new tab)',
  );
  await expect(contact.locator('.contact-email')).toHaveText('kushnirenkoecaterina@gmail.com');
});

test('no CV download or CV note anywhere', async ({ page }) => {
  for (const path of ['/', '/writeups/', '/nope/']) {
    await page.goto(path);
    await expect(page.locator('a[download], a[href$=".pdf"]')).toHaveCount(0);
    expect(await page.locator('body').textContent()).not.toMatch(/\bCV\b/);
  }
});

test('with the flag off there is no form and no form origin in the CSP', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('form')).toHaveCount(0);
  const csp = await page
    .locator('meta[http-equiv="content-security-policy"]')
    .getAttribute('content');
  expect(csp).not.toContain('web3forms');
});

test('unknown paths return 404 with the 404 copy and a working link home', async ({ page }) => {
  const res = await page.goto('/nope/');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('404: path not found');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await page.getByRole('link', { name: 'Back to the homepage' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('h1')).toHaveText('Ecaterina Kushnirenko');
});

test('header section links on the 404 page point home', async ({ page }) => {
  await page.goto('/does-not-exist/');
  await expect(page.locator('.nav-row a').first()).toHaveAttribute('href', '/#achievements');
});
