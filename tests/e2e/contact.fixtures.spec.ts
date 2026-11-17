// M7 acceptance with the form flag on (fixture build, CONTACT_FORM=true): honeypot, required
// validation, and every inline state with the network mocked.
import { expect, test } from '@playwright/test';

const ENDPOINT = 'https://api.web3forms.com/submit';

test('form markup: honeypot, required fields, provider in the CSP', async ({ page }) => {
  await page.goto('/');
  const form = page.locator('#contact form');
  await expect(form).toHaveAttribute('action', ENDPOINT);
  const honeypot = form.locator('input[name="botcheck"]');
  await expect(honeypot).toHaveAttribute('tabindex', '-1');
  await expect(form.locator('.honeypot')).toHaveAttribute('aria-hidden', 'true');
  for (const name of ['name', 'email', 'message']) {
    await expect(form.locator(`[name="${name}"]`)).toHaveAttribute('required', '');
  }
  await expect(form.locator('input[name="email"]')).toHaveAttribute('type', 'email');
  const csp = await page
    .locator('meta[http-equiv="content-security-policy"]')
    .getAttribute('content');
  expect(csp).toContain("connect-src 'self' https://api.web3forms.com");
  expect(csp).toContain("form-action 'self' https://api.web3forms.com");
});

test('empty submit shows inline errors linked by aria-describedby', async ({ page }) => {
  await page.goto('/');
  const form = page.locator('#contact form');
  await form.getByRole('button', { name: 'Send message' }).click();
  const name = form.getByLabel('Name');
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(name).toBeFocused();
  await expect(name).toHaveAccessibleDescription(/This field is required\./);
  await form.getByLabel('Name').fill('Recruiter');
  await form.getByLabel('Your email').fill('not-an-email');
  await form.getByLabel('Message').fill('Hello');
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(form.getByLabel('Your email')).toHaveAccessibleDescription(
    /Enter an email address like name@example\.com\./,
  );
});

const fill = async (page: import('@playwright/test').Page) => {
  const form = page.locator('#contact form');
  await form.getByLabel('Name').fill('Recruiter');
  await form.getByLabel('Your email').fill('r@example.com');
  await form.getByLabel('Message').fill('We are hiring.');
  return form;
};

test('success state', async ({ page }) => {
  let release: () => void = () => {};
  const gate = new Promise<void>((r) => (release = r));
  await page.route(ENDPOINT, async (route) => {
    await gate;
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"success":true}' });
  });
  await page.goto('/');
  const form = await fill(page);
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(form.locator('.cform-submit')).toHaveText(/Sending\.\.\./);
  await expect(form.locator('.cform-submit')).toHaveAttribute('aria-disabled', 'true');
  release();
  await expect(form.getByRole('status')).toHaveText("Received. I'll reply by email.");
  await expect(form.getByLabel('Name')).toHaveValue('');
});

test('network error state', async ({ page }) => {
  await page.route(ENDPOINT, (route) => route.abort());
  await page.goto('/');
  const form = await fill(page);
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(form.getByRole('alert')).toContainText("That didn't send.");
});

test('monthly limit state', async ({ page }) => {
  await page.route(ENDPOINT, (route) => route.fulfill({ status: 429, body: '{}' }));
  await page.goto('/');
  const form = await fill(page);
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(form.getByRole('alert')).toContainText('over its monthly limit');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`axe ${colorScheme}: form on the band has 0 violations`, async ({ page }) => {
    const { default: AxeBuilder } = await import('@axe-core/playwright');
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('/');
    await page.locator('#contact form').getByRole('button', { name: 'Send message' }).click();
    const results = await new AxeBuilder({ page })
      .include('#contact')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}
