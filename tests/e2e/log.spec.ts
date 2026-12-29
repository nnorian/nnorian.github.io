// M4 acceptance (05-spec §2.2, §9) on the real content.
import { expect, test } from '@playwright/test';

const tiles = '#achievements .tile';

test('order: pinned CWES, then file order, then the GitHub tile', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator(`${tiles} h3`)).toHaveText([
    'HTB Certified Web Exploitation Specialist (CWES)',
    'AI Red Teamer, Hack The Box Academy × Google',
    'TalTech Cyber Security Summer School',
    /Hack The Box$/, // SOC Analyst title still carries a [TBC] placeholder
    'Google Cybersecurity Professional Certificate, Coursera',
    'github.com/nnorian',
  ]);
});

for (const width of [375, 768, 1280, 1920]) {
  test(`CWES is visually first at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const boxes = await page.locator(tiles).evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { top: Math.round(r.top), left: Math.round(r.left) };
      }),
    );
    const [first, ...rest] = boxes;
    for (const b of rest) {
      expect(b.top > first!.top || (b.top === first!.top && b.left > first!.left)).toBe(true);
    }
  });
}

test('chips render only for types that have tiles', async ({ page }) => {
  await page.goto('/');
  const labels = page.locator('#achievements .chips label');
  await expect(labels).toHaveText(['All', 'Certs', 'Training', 'Projects']);
});

test('a tile with date: null shows only its type', async ({ page }) => {
  await page.goto('/');
  const label = page.locator(`${tiles}:has(h3:text("AI Red Teamer")) .tile-label`);
  await expect(label).toHaveText('Training');
  const dated = page.locator(`${tiles}:has(h3:text("TalTech")) .tile-label`);
  await expect(dated).toHaveText(/Training\s*·\s*July 2025/);
  await expect(dated.locator('time')).toHaveAttribute('datetime', '2025-07');
});

test('links render only where href is set', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator(`${tiles} a`)).toHaveCount(2);
  await expect(page.locator(`${tiles} a`).first()).toHaveAttribute(
    'href',
    /^https:\/\/academy\.hackthebox\.com\/achievement\/badge\//,
  );
  await expect(page.locator(`${tiles} a`).last()).toHaveText('See projects');
  await expect(page.locator(`${tiles} a`).last()).toHaveAttribute('href', '#projects');
});

test.describe('filter with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });

  test('chips filter tiles via CSS only', async ({ page }) => {
    await page.goto('/');
    const visible = page.locator(`${tiles}:visible`);
    await expect(visible).toHaveCount(6);

    await page.locator('#achievements label', { hasText: 'Training' }).click();
    await expect(visible).toHaveCount(4);
    for (const type of await visible.evaluateAll((els) =>
      els.map((e) => e.getAttribute('data-type')),
    ))
      expect(type).toBe('training');

    await page.locator('#achievements label', { hasText: 'Certs' }).click();
    await expect(visible).toHaveCount(1);
    await expect(visible.locator('h3')).toContainText('CWES');

    await page.locator('#achievements label', { hasText: 'Projects' }).click();
    await expect(visible.locator('h3')).toHaveText('github.com/nnorian');

    await page.locator('#achievements label', { hasText: 'All' }).click();
    await expect(visible).toHaveCount(6);
    await expect(page.locator('#achievements .log-empty')).toBeHidden();
  });
});

test('chips are a keyboard-operable radio group', async ({ page }) => {
  await page.goto('/');
  const group = page.getByRole('group', { name: 'Filter achievements by type' });
  await group.getByRole('radio', { name: 'All' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: 'Certs' })).toBeChecked();
  await expect(page.locator(`${tiles}:visible`)).toHaveCount(1);
});
