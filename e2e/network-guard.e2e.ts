import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { guardNetwork } from './support/network-guard.ts';

const fixtureUrl = (name: string) =>
  pathToFileURL(resolve(import.meta.dirname, 'fixtures', name)).href;

const remoteImage = 'https://remote.example.test/pixel.png';

test.describe('network guard', () => {
  test('records a remote image request when the page has no CSP', async ({ page, context }) => {
    const url = fixtureUrl('remote-image-no-csp.html');
    const record = await guardNetwork(context, url);
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    expect(record.requests).toContain(remoteImage);
  });

  test('records a remote image blocked by the CSP as a violation', async ({ page, context }) => {
    const url = fixtureUrl('remote-image-with-csp.html');
    const record = await guardNetwork(context, url);
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    expect(record.cspViolations).toContain(remoteImage);
  });

  test("does not record the page's own URL or data: URLs", async ({ page, context }) => {
    const url = fixtureUrl('remote-image-no-csp.html');
    const record = await guardNetwork(context, url);
    await page.goto(url);
    await page.waitForLoadState('networkidle');
    expect(record.requests).toEqual([remoteImage]);
  });
});
