// M5 acceptance (05-spec §9): about, experience, projects, skills, education.
import { hasBlockedText, hasTextRules } from '../../scripts/blocklist.ts';
import { expect, test } from '@playwright/test';

test('timeline reads "April 2026 to present" to screen readers', async ({ page }) => {
  await page.goto('/');
  const first = page.locator('#experience .folder').first();
  await expect(first.locator('.visually-hidden')).toHaveText('April 2026 to present');
  // the visible short range is hidden from the accessibility tree, so it is not read twice
  await expect(first.locator('.tab-dates')).toHaveAttribute('aria-hidden', 'true');
  await expect(first.getByRole('heading', { level: 3 })).toHaveText('Cybersecurity Engineer');
});

test('current role carries the Current stamp; past roles do not', async ({ page }) => {
  await page.goto('/');
  const folders = page.locator('#experience .folder');
  await expect(folders).toHaveCount(3);
  await expect(folders.nth(0).locator('.stamp')).toHaveText('Current');
  await expect(folders.nth(1).locator('.stamp')).toHaveCount(0);
  await expect(folders.nth(2).locator('.stamp')).toHaveCount(0);
});

test('confirmed projects render, with a repo link only where repo is set', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#projects .case')).toHaveCount(3);
  // the CODWER lab was internship work and has no public repo (04 §5)
  await expect(page.locator('#projects .case').first().locator('.case-repo')).toHaveCount(0);
  const repos = page.locator('#projects .case-repo');
  await expect(repos).toHaveCount(2);
  await expect(repos.nth(0)).toHaveAttribute('href', /\/log-threat-detector$/);
  await expect(repos.nth(1)).toHaveAttribute('href', /\/security-monitoring-platform$/);
});

test('no city string anywhere', async ({ page }) => {
  test.skip(!hasTextRules, 'needs the city in .blocklist or CLEAN_BLOCKLIST');
  await page.goto('/');
  const text = (await page.locator('body').textContent()) ?? '';
  expect(hasBlockedText(text ?? '')).toBe(false);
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
