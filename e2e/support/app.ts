import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type BrowserContext, type Page } from '@playwright/test';
import type { Student } from '../../src/lib/domain/model.ts';
import { STORAGE_KEY } from '../../src/lib/domain/storage.ts';
import { builtFileUrl } from './built-file.ts';
import { guardNetwork, type GuardRecord } from './network-guard.ts';

export type ScreenWidth = 390 | 1280;
export const SCREEN_WIDTHS: readonly ScreenWidth[] = [390, 1280];

const SCREENSHOT_DIR = resolve(import.meta.dirname, '../../e2e-output/screenshots');
const MIN_TARGET = 44;
const INTERACTIVE =
  'a[href], button, input:not([type=file]), select, textarea, [role=button], [role=menuitem]';

/**
 * Opens the built file over file:// at the given width with the network guard active.
 * Seeded students are written before the app script runs, and only while nothing is stored,
 * so a reload or a second page never re-seeds over saved changes.
 */
export async function openApp(
  page: Page,
  context: BrowserContext,
  options: { width: ScreenWidth; height?: number; hash?: string; students?: Student[] },
): Promise<GuardRecord> {
  const record = await guardNetwork(context, builtFileUrl);
  await page.setViewportSize({ width: options.width, height: options.height ?? 900 });
  if (options.students) {
    const stored = JSON.stringify({ schemaVersion: 1, students: options.students });
    await context.addInitScript(
      ({ key, value }) => {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
      },
      { key: STORAGE_KEY, value: stored },
    );
  }
  await page.goto(builtFileUrl + (options.hash ?? ''), { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');
  return record;
}

/** Screenshot, axe (default rules), horizontal-scroll and 44px target-size checks. */
export async function checkScreen(page: Page, name: string, width: ScreenWidth): Promise<void> {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  await page.screenshot({ path: resolve(SCREENSHOT_DIR, `${name}-${width}.png`), fullPage: true });

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join('; ')}`),
    'axe violations',
  ).toEqual([]);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, 'page scrolls horizontally').toBeLessThanOrEqual(0);

  const small = await page.$$eval(
    INTERACTIVE,
    (elements, min) =>
      elements.flatMap((el) => {
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        if (style.visibility === 'hidden' || style.display === 'none') return [];
        if (box.width === 0 || box.height === 0) return [];
        if (box.width >= min && box.height >= min) return [];
        const text = (el.textContent ?? '').trim().slice(0, 30);
        return [`${el.tagName.toLowerCase()} "${text}" ${box.width}x${box.height}`];
      }),
    MIN_TARGET,
  );
  expect(small, `interactive elements under ${MIN_TARGET}x${MIN_TARGET}px`).toEqual([]);
}

export function expectNoNetwork(record: GuardRecord): void {
  expect(record.requests, `unexpected requests: ${record.requests.join(', ')}`).toEqual([]);
  expect(record.cspViolations, `CSP violations: ${record.cspViolations.join(', ')}`).toEqual([]);
}
