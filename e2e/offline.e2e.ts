import { test, expect } from '@playwright/test';
import { builtFileUrl } from './support/built-file.ts';
import { guardNetwork } from './support/network-guard.ts';

test('the built file renders the Students screen over file:// without any network request', async ({
  page,
  context,
}) => {
  const record = await guardNetwork(context, builtFileUrl);

  await page.goto(builtFileUrl, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');

  await expect(page.getByRole('heading', { level: 1, name: 'Students' })).toBeVisible();
  expect(record.requests, `unexpected requests: ${record.requests.join(', ')}`).toEqual([]);
  expect(record.cspViolations, `CSP violations: ${record.cspViolations.join(', ')}`).toEqual([]);
});
