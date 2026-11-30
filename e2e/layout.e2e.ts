import { test, expect, type Locator, type Page } from '@playwright/test';
import type { Student } from '../src/lib/domain/model.ts';
import { SCREEN_WIDTHS, openApp } from './support/app.ts';

const sam: Student = {
  id: 'a',
  label: 'Sam',
  skills: ['Use words'],
  episodeDescription: 'd',
  episodes: [],
};
const longLabel = 'Wolfeschlegelsteinhausen'; // 24 characters, no break opportunity
const longStudent: Student = { ...sam, id: 'long', label: longLabel };

const STORAGE = /stored in this browser/;

async function box(locator: Locator) {
  const b = await locator.boundingBox();
  if (!b) throw new Error('element has no bounding box');
  return b;
}

function storage(page: Page) {
  return page.getByText(STORAGE);
}

for (const width of SCREEN_WIDTHS) {
  test.describe(`layout at ${width}px`, () => {
    test('the Student page management controls have equal heights', async ({ page, context }) => {
      await openApp(page, context, { width, students: [sam], hash: '#/students/a' });
      const controls = [
        page.getByRole('link', { name: 'Skills' }),
        page.getByRole('button', { name: 'Download log for Excel (.csv)' }),
        page.getByRole('button', { name: 'Delete student' }),
      ];
      const boxes = await Promise.all(controls.map(box));
      for (const b of boxes) expect(Math.abs(b.height - boxes[0].height)).toBeLessThanOrEqual(1);
      if (width === 1280) {
        for (const b of boxes) expect(Math.abs(b.y - boxes[0].y)).toBeLessThanOrEqual(1);
      }
    });

    test('the storage statement follows the student list', async ({ page, context }) => {
      await openApp(page, context, { width, students: [sam] });
      const list = page.getByRole(width === 1280 ? 'table' : 'list', { name: 'Students' });
      const l = await box(list);
      expect((await box(storage(page))).y).toBeGreaterThanOrEqual(l.y + l.height);
    });

    test('the storage statement follows the empty-state button', async ({ page, context }) => {
      await openApp(page, context, { width, students: [] });
      const add = await box(page.getByRole('button', { name: 'Add your first student' }));
      expect((await box(storage(page))).y).toBeGreaterThanOrEqual(add.y + add.height);
    });

    test('the storage statement follows Save skill labels on the Skills screen', async ({
      page,
      context,
    }) => {
      await openApp(page, context, { width, students: [sam], hash: '#/students/a/skills' });
      const save = await box(page.getByRole('button', { name: 'Save skill labels' }));
      expect((await box(storage(page))).y).toBeGreaterThanOrEqual(save.y + save.height);
    });

    test('the storage statement follows Save episode on the Record screen', async ({
      page,
      context,
    }) => {
      await openApp(page, context, { width, students: [sam], hash: '#/students/a/record' });
      if (width === 390) {
        await page.getByRole('radio', { name: 'Recess' }).click();
        await page.getByRole('radio', { name: 'Unknown' }).click();
      }
      const save = await box(page.getByRole('button', { name: 'Save episode' }));
      expect((await box(storage(page))).y).toBeGreaterThanOrEqual(save.y + save.height);
    });
  });
}

test.describe('layout at 1280px', () => {
  for (const [name, hash] of [
    ['Students', ''],
    ['Student', '#/students/a'],
  ] as const) {
    test(`the header text lines up with the ${name} screen heading`, async ({ page, context }) => {
      await openApp(page, context, { width: 1280, students: [sam], hash });
      const header = await box(page.getByText('Safe Hands Log', { exact: true }));
      const h1 = await box(page.getByRole('heading', { level: 1 }));
      expect(Math.abs(header.x - h1.x)).toBeLessThanOrEqual(1);
    });
  }
});

test.describe('layout at 390px', () => {
  test('a long student label wraps beside the More trigger without colliding', async ({
    page,
    context,
  }) => {
    await openApp(page, context, { width: 390, students: [longStudent] });
    const link = await box(page.getByRole('link', { name: longLabel, exact: true }));
    const more = await box(page.getByRole('button', { name: `More actions for ${longLabel}` }));
    const card = await box(page.getByRole('listitem'));
    expect(more.y).toBeGreaterThanOrEqual(link.y);
    expect(more.y).toBeLessThanOrEqual(link.y + link.height);
    const overlaps =
      more.x < link.x + link.width &&
      more.x + more.width > link.x &&
      more.y < link.y + link.height &&
      more.y + more.height > link.y;
    expect(overlaps).toBe(false);
    expect(more.x + more.width).toBeLessThanOrEqual(card.x + card.width);
  });
});
