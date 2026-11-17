// M5 acceptance (05-spec §9): about, experience, projects, skills, education.
import { expect, test } from '@playwright/test';

test('timeline reads "April 2026 to present" to screen readers', async ({ page }) => {
  await page.goto('/');
  const first = page.locator('#experience .folder').first();
  await expect(first.locator('.visually-hidden')).toHaveText('April 2026 to present');
  // the visible short range is hidden from the accessibility tree, so it is not read twice
  await expect(first.locator('.tab-dates')).toHaveAttribute('aria-hidden', 'true');
  await expect(first.getByRole('heading', { level: 3 })).toHaveText(
    'Junior Cybersecurity Engineer',
  );
});

test('current role carries the Current stamp; past roles do not', async ({ page }) => {
  await page.goto('/');
  const folders = page.locator('#experience .folder');
  await expect(folders).toHaveCount(3);
  await expect(folders.nth(0).locator('.stamp')).toHaveText('Current');
  await expect(folders.nth(1).locator('.stamp')).toHaveCount(0);
  await expect(folders.nth(2).locator('.stamp')).toHaveCount(0);
});

test('unconfirmed projects are not in the DOM', async ({ page }) => {
  await page.goto('/');
  const html = await page.content();
  for (const id of ['log-threat-detector', 'security-automation', 'security-monitoring-platform']) {
    expect(html).not.toContain(`>${id}<`);
  }
  await expect(page.locator('#projects .case')).toHaveCount(1);
  // no repo → no repo link (04 §5)
  await expect(page.locator('#projects .case-repo')).toHaveCount(0);
});

test('no city string anywhere', async ({ page }) => {
  await page.goto('/');
  const text = (await page.locator('body').textContent()) ?? '';
  expect(text).not.toMatch(/\bcity:/i);
});

test('skills render as plain lists with no numeric data', async ({ page }) => {
  await page.goto('/');
  const groups = page.locator('#skills .group');
  await expect(groups).toHaveCount(5);
  await expect(
    page.locator('#skills progress, #skills meter, #skills [role=progressbar]'),
  ).toHaveCount(0);
  const text = (await page.locator('#skills .skill-grid').textContent()) ?? '';
  expect(text).not.toMatch(/\d+\s*%|\b\d\/\d+\b|★/);
  // separators are drawn in CSS, not typed into the list
  expect(text).not.toContain('·');
});

test('education shows degree, school and languages', async ({ page }) => {
  await page.goto('/');
  const edu = page.locator('#education');
  await expect(edu.getByRole('heading', { level: 3 })).toContainText('Software Engineering');
  await expect(edu.locator('.langs li')).toHaveCount(4);
});

test('about body renders three paragraphs and links to experience', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#about .about p')).toHaveCount(3);
  await expect(page.locator('#about .arrow-link')).toHaveAttribute('href', '#experience');
});
