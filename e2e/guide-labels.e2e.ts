import { test, expect } from '@playwright/test';
import { resolve } from 'node:path';
import { GUIDES } from '../scripts/release-check.ts';
import { labelProblems } from './support/guide-labels.ts';

const ROOT = resolve(import.meta.dirname, '..');
const fixture = (name: string) => resolve(import.meta.dirname, 'fixtures/guides', name);

test.describe('guide label conformance', () => {
  for (const guide of GUIDES) {
    test(`every label ${guide.source} marks is on its screen`, async ({ browser }) => {
      const problems = await labelProblems(browser, resolve(ROOT, guide.source));
      expect(problems, problems.join('\n')).toEqual([]);
    });
  }

  test('accepts a real exact mark and a real contains mark', async ({ browser }) => {
    expect(await labelProblems(browser, fixture('good-labels.html'))).toEqual([]);
  });

  test('reports a label that is not on the screen it names', async ({ browser }) => {
    expect(await labelProblems(browser, fixture('wrong-label.html'))).toEqual([
      'wrong-label.html: "Add a pupil" is not on screen "students-empty"',
    ]);
  });

  test('reports a mark that names a screen not in the screen list', async ({ browser }) => {
    expect(await labelProblems(browser, fixture('unknown-screen.html'))).toEqual([
      'unknown-screen.html: "Add your first student" names unknown screen "no-such-screen"',
    ]);
  });

  test('reports a mark that has no screen on it or its ancestors', async ({ browser }) => {
    expect(await labelProblems(browser, fixture('no-screen.html'))).toEqual([
      'no-screen.html: "Add your first student" names no screen',
    ]);
  });
});
