import { expect, test } from '@playwright/test';
import http from 'node:http';
import { aboutSchema, url } from '../../src/lib/schemas.ts';

test('content links accept https only', () => {
  expect(url.safeParse('https://example.com/verify').success).toBe(true);
  for (const bad of [
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:text/html,x',
    'http://example.com/',
  ])
    expect(url.safeParse(bad).success, bad).toBe(false);
  const about = { headline: 'a', sub: 'b', body: 'c' };
  const cta = (href: string) => aboutSchema.safeParse({ ...about, cta: { label: 'x', href } });
  expect(cta('#experience').success).toBe(true);
  expect(cta('javascript:alert(1)').success).toBe(false);
});

test('security.txt has a contact and expires in the future, within about a year', async ({
  request,
}) => {
  const res = await request.get('/.well-known/security.txt');
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toMatch(/^Contact: mailto:\S+@\S+$/m);
  const days = (Date.parse(/^Expires: (.+)$/m.exec(body)?.[1] ?? '') - Date.now()) / 86_400_000;
  expect(days).toBeGreaterThan(0);
  expect(days).toBeLessThanOrEqual(366);
});

test('test server rejects traversal and malformed paths', async ({ baseURL }) => {
  const { hostname, port } = new URL(baseURL ?? '');
  // raw request: fetch would normalise the path
  const status = (path: string) =>
    new Promise<number | undefined>((resolve, reject) => {
      http
        .get({ hostname, port, path }, (res) => {
          res.resume();
          resolve(res.statusCode);
        })
        .on('error', reject);
    });
  expect(await status('/..%2fdist-fixtures/index.html')).toBe(403);
  expect(await status('/..%2fpackage.json')).toBe(403);
  expect(await status('/%ff')).toBe(400);
  expect(await status('/')).toBe(200);
});
