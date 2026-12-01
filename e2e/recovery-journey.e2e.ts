import { test, expect } from '@playwright/test';
import type { Episode, Student } from '../src/lib/domain/model.ts';
import { SCHEMA_VERSION } from '../src/lib/domain/model.ts';
import { STORAGE_KEY } from '../src/lib/domain/storage.ts';
import { expectNoNetwork, openApp } from './support/app.ts';
import { downloadFrom } from './support/download.ts';

function episode(id: string, localDateTime: string, rest: Partial<Episode>): Episode {
  return { id, setting: 'recess', justBefore: 'U', hit: true, skill: '', localDateTime, ...rest };
}

// Ava's list was renamed from 'Use words', which her older episodes still carry.
const ava: Student = {
  id: 'ava',
  label: 'Ava "Ace", Jr',
  skills: ['Use calm words', 'Ask for help'],
  episodeDescription: 'Hitting, kicking or pushing another person.',
  episodes: [
    episode('a1', '2026-11-02T09:05', {
      setting: 'arrival',
      justBefore: 'T',
      hit: false,
      skill: 'Use words',
    }),
    episode('a2', '2026-11-09T13:10', { setting: 'transition', justBefore: 'W', hit: true }),
    episode('a3', '2026-11-16T10:45', {
      setting: 'recess',
      justBefore: 'P',
      hit: true,
      skill: 'Use calm words',
    }),
  ],
};
const ben: Student = {
  id: 'ben',
  label: 'Ben',
  skills: ['Count, then breathe', '=Take a break'],
  episodeDescription: '=Hits or kicks, even once',
  episodes: [
    episode('b1', '2026-11-03T11:30', {
      setting: 'lunch',
      justBefore: 'L',
      hit: true,
      skill: 'Count, then breathe',
    }),
    episode('b2', '2026-11-10T14:20', {
      setting: 'centers',
      justBefore: 'D',
      hit: false,
      skill: '=Take a break',
    }),
    episode('b3', '2026-11-17T08:50', { setting: 'whole', justBefore: 'O', hit: true }),
    episode('b4', '2026-11-18T15:00', { setting: 'small', justBefore: 'T', hit: true }),
  ],
};
const cara: Student = {
  id: 'cara',
  label: 'Cara',
  skills: ['Walk away'],
  episodeDescription: 'Hitting, kicking or pushing another person.',
  episodes: [],
};
const dev: Student = {
  id: 'dev',
  label: 'Dev',
  skills: ['Ask for help'],
  episodeDescription: 'Hitting, kicking or pushing another person.',
  episodes: [
    episode('d1', '2026-11-04T09:40', {
      setting: 'independent',
      justBefore: 'U',
      hit: false,
      skill: 'Ask for help',
    }),
    episode('d2', '2026-11-11T12:15', { setting: 'partner', justBefore: 'P', hit: true }),
    episode('d3', '2026-11-19T10:05', {
      setting: 'recess',
      justBefore: 'W',
      hit: true,
      skill: 'Ask for help',
    }),
  ],
};
const students = [ava, ben, cara, dev];

test.describe('recovering lost data', () => {
  test('restores every student from their downloaded logs after browser data is lost', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280 });

    // Seeded by hand rather than through openApp's students option, which would re-seed after the wipe.
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [STORAGE_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, students })],
    );
    await page.reload();
    for (const s of students) {
      await expect(page.getByRole('button', { name: `More actions for ${s.label}` })).toBeVisible();
    }
    const readStudents = () =>
      page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)!).students as unknown,
        STORAGE_KEY,
      );
    const before = await readStudents();
    expect(before).toEqual(students);

    const downloads = [];
    for (const s of students) {
      downloads.push({
        label: s.label,
        ...(await downloadFrom(page, async () => {
          await page.getByRole('button', { name: `More actions for ${s.label}` }).click();
          await page.getByRole('menuitem', { name: 'Download log for Excel (.csv)' }).click();
        })),
      });
    }
    expect(new Set(downloads.map((d) => d.name)).size).toBe(students.length);

    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.getByRole('button', { name: 'Add your first student' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^More actions for/ })).toHaveCount(0);
    expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBeNull();

    for (const d of downloads) {
      const chooser = page.waitForEvent('filechooser');
      await page.getByRole('button', { name: 'Restore from a downloaded file' }).click();
      await (await chooser).setFiles(d.path);
      await expect(page.getByText(`${d.label} added.`)).toBeVisible();
    }

    expect(await readStudents()).toEqual(before);
    expectNoNetwork(record);
  });
});
