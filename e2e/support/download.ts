import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

/** Clicks via `click`, waits for the resulting download, and returns its name, saved path and text. */
export async function downloadFrom(page: Page, click: () => Promise<void>) {
  const download = page.waitForEvent('download');
  await click();
  const file = await download;
  const path = await file.path();
  return { name: file.suggestedFilename(), path, text: readFileSync(path, 'utf-8') };
}
