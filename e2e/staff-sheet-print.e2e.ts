import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import type { Student } from '../src/lib/domain/model.ts';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';
import { printToPdf } from './support/print.ts';

// Distinct 40-character (MAX_SKILL_LENGTH) skills written as ordinary sentences, so they wrap the way
// real skills do instead of as unbroken capital letters.
const skills = [
  'Squeeze a stress ball instead of hitting',
  'Ask an adult for help with big feelings!',
  'Say stop in a calm voice to a classmate!',
  'Walk to the calm corner and take a break',
];
const sam: Student = {
  id: 'sam',
  label: 'Sam',
  skills: ['Use words', 'Ask for a break'],
  episodeDescription: 'Hitting, kicking or pushing another person.',
  episodes: [],
};
const worstCaseStudent: Student = { ...sam, skills };
const STAFF_SHEET = '#/students/sam/staff-sheet';
// Letter minus 0.42in margins, as CSS px: the box the printed sheet lays out in.
const PRINT_WIDTH_PX = Math.floor(7.66 * 96);
const PRINT_HEIGHT_PX = 10.16 * 96;
const OUTPUT_DIR = resolve(import.meta.dirname, '../e2e-output');

const sheet = (page: Page) => page.locator('[data-print-root]');
const region = (page: Page) => page.getByRole('region', { name: 'Staff sheet preview' });
const toggle = (page: Page) => page.getByRole('button', { name: /^(Show|Hide) preview$/ });
const printButton = (page: Page) => page.getByRole('button', { name: 'Print staff sheet' });
const editor = (page: Page) => page.getByLabel('What counts as one episode?');
const settingField = (page: Page) =>
  page.getByLabel('Setting or activity for this sheet (optional)');

// 650 characters in ordinary prose, with exactly 5 line breaks.
const PROSE = 'Hitting, kicking or pushing another person, or throwing something at them. '.repeat(
  3,
);
const WORST_DESCRIPTION = Array.from({ length: 6 }, (_, i) => {
  const length = i < 5 ? 107 : 110;
  return `Part ${i + 1}: ${PROSE}`.slice(0, length - 1) + '.';
}).join('\n');
const WORST_SETTING = 'S'.repeat(60);

test.describe('staff sheet preview and print', () => {
  test('worst-case fixtures are 650 characters with 5 line breaks and four 40-character skills', () => {
    expect(skills.map((k) => k.length)).toEqual([40, 40, 40, 40]);
    expect(WORST_DESCRIPTION).toHaveLength(650);
    expect(WORST_DESCRIPTION.split('\n')).toHaveLength(6);
  });

  test('phone preview starts collapsed with Print in the first screen, and Show preview reveals it', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, {
      width: 390,
      height: 844,
      students: [sam],
      hash: STAFF_SHEET,
    });
    await expect(region(page)).toBeHidden();
    await expect(toggle(page)).toBeVisible();
    await checkScreen(page, 'staff-sheet-preview-closed', 390);

    const box = await printButton(page).boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(844);

    await toggle(page).click();
    await expect(region(page)).toBeVisible();
    await expect(toggle(page)).toHaveText('Hide preview');
    await checkScreen(page, 'staff-sheet-preview-open', 390);
    expectNoNetwork(record);
  });

  test('computer width always shows the preview with no toggle', async ({ page, context }) => {
    const record = await openApp(page, context, {
      width: 1280,
      students: [sam],
      hash: STAFF_SHEET,
    });
    await expect(toggle(page)).toBeHidden();
    await expect(region(page)).toBeVisible();
    await expect(sheet(page).locator('p', { hasText: sam.episodeDescription })).toHaveCSS(
      'white-space',
      'pre-wrap',
    );
    await expect(sheet(page).locator('p', { hasText: 'Date ____________' })).toHaveCSS(
      'white-space',
      'pre-wrap',
    );
    await checkScreen(page, 'staff-sheet-preview', 1280);
    expectNoNetwork(record);
  });

  for (const width of SCREEN_WIDTHS) {
    test(`print media at ${width}px shows only the sheet`, async ({ page, context }) => {
      await openApp(page, context, { width, students: [sam], hash: STAFF_SHEET });
      await page.emulateMedia({ media: 'print' });
      await expect(sheet(page)).toBeVisible();
      const hidden = [
        page.locator('header').first(),
        page.getByRole('heading', { level: 1 }),
        page.getByRole('link', { name: 'Back to Sam' }),
        editor(page),
        settingField(page),
        page.getByRole('button', { name: 'Save episode description' }),
        printButton(page),
        toggle(page),
        page.getByRole('status').first(),
        page.getByText(/stored in this browser/),
      ];
      for (const el of hidden) await expect(el).toBeHidden();
    });

    test(`print media at ${width}px is black on white`, async ({ page, context }) => {
      await openApp(page, context, { width, students: [sam], hash: STAFF_SHEET });
      await page.emulateMedia({ media: 'print' });
      const offenders = await page.evaluate(() => {
        const ok = (bg: string) => bg === 'rgba(0, 0, 0, 0)' || bg === 'rgb(255, 255, 255)';
        const out: string[] = [];
        const root = document.querySelector('[data-print-root]')!;
        for (const el of [root, ...root.querySelectorAll('*')]) {
          const s = getComputedStyle(el);
          if (s.color !== 'rgb(0, 0, 0)') out.push(`${el.tagName} color ${s.color}`);
          if (!ok(s.backgroundColor)) out.push(`${el.tagName} background ${s.backgroundColor}`);
          for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
            const w = parseFloat(s[`border${side}Width`]);
            const c = s[`border${side}Color`];
            if (w > 0 && c !== 'rgb(0, 0, 0)') out.push(`${el.tagName} border-${side} ${c}`);
          }
        }
        if (!ok(getComputedStyle(document.body).backgroundColor)) out.push('body background');
        return out;
      });
      expect(offenders).toEqual([]);
    });

    test(`worst case prints on one letter page at ${width}px using unsaved text`, async ({
      page,
      context,
    }) => {
      await openApp(page, context, { width, students: [worstCaseStudent], hash: STAFF_SHEET });
      await editor(page).fill(WORST_DESCRIPTION);
      await settingField(page).fill(WORST_SETTING);
      await expect(sheet(page)).toContainText(WORST_SETTING);
      mkdirSync(OUTPUT_DIR, { recursive: true });
      const pdf = await printToPdf(
        page,
        resolve(OUTPUT_DIR, `staff-sheet-worst-case-${width}.pdf`),
      );
      expect(pdf.pageCount).toBe(1);
      expect(pdf.pageSizesPt[0]).toEqual({ width: 612, height: 792 });
    });
  }

  test('worst case fills no more than 95% of the printable page height and breaks no choice label inside a word', async ({
    page,
    context,
  }) => {
    await openApp(page, context, { width: 1280, students: [worstCaseStudent], hash: STAFF_SHEET });
    await editor(page).fill(WORST_DESCRIPTION);
    await settingField(page).fill(WORST_SETTING);
    await page.emulateMedia({ media: 'print' });
    await page.setViewportSize({ width: PRINT_WIDTH_PX, height: 1000 });

    const height = await sheet(page).evaluate((el) => el.getBoundingClientRect().height);
    expect(height).toBeLessThanOrEqual(PRINT_HEIGHT_PX * 0.95);

    const splitWords = await sheet(page).evaluate((root) => {
      const out: string[] = [];
      for (const li of root.querySelectorAll('li')) {
        const text = li.lastElementChild!.firstChild as Text;
        for (const m of text.data.matchAll(/[^\s/-]+/g)) {
          const range = document.createRange();
          range.setStart(text, m.index);
          range.setEnd(text, m.index + m[0].length);
          if (range.getClientRects().length > 1) out.push(`${li.textContent}: ${m[0]}`);
        }
      }
      return out;
    });
    expect(splitWords).toEqual([]);
  });
});
