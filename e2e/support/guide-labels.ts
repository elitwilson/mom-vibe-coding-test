import type { Browser, Page } from '@playwright/test';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { GUIDE_SCREENS, openGuideScreen, type GuideScreen } from './screens.ts';

export type LabelMatch = 'exact' | 'contains';
export interface LabelMark {
  guide: string;
  label: string;
  match: LabelMatch;
  screen: string | null;
}

const ROLES = [
  'button',
  'link',
  'heading',
  'radio',
  'checkbox',
  'textbox',
  'combobox',
  'tab',
  'menuitem',
  'dialog',
  'region',
  'list',
] as const;

/** Reads every [data-ui] element of a guide, resolving its screen from the nearest data-screen. */
export async function readLabelMarks(page: Page, htmlPath: string): Promise<LabelMark[]> {
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  const guide = basename(htmlPath);
  const marks = await page.$$eval('[data-ui]', (elements) =>
    elements.map((el) => ({
      label: (el.textContent ?? '').replace(/\s+/g, ' ').trim(),
      contains: el.getAttribute('data-ui') === 'contains',
      screen: el.closest('[data-screen]')?.getAttribute('data-screen') ?? null,
    })),
  );
  return marks.map((m) => ({
    guide,
    label: m.label,
    match: m.contains ? 'contains' : 'exact',
    screen: m.screen,
  }));
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function isLabelOnScreen(page: Page, mark: LabelMark): Promise<boolean> {
  const name = mark.match === 'exact' ? mark.label : new RegExp(escapeRegExp(mark.label));
  const exact = mark.match === 'exact' ? { exact: true } : {};
  const locators = [
    page.getByText(name, exact),
    page.getByLabel(name, exact),
    ...ROLES.map((role) => page.getByRole(role, { name, ...exact })),
  ];
  for (const locator of locators) {
    if ((await locator.filter({ visible: true }).count()) > 0) return true;
  }
  return false;
}

export async function labelProblems(browser: Browser, htmlPath: string): Promise<string[]> {
  const readContext = await browser.newContext();
  let marks: LabelMark[];
  try {
    marks = await readLabelMarks(await readContext.newPage(), htmlPath);
  } finally {
    await readContext.close();
  }

  const problems: string[] = [];
  const byScreen = new Map<string, LabelMark[]>();
  for (const mark of marks) {
    if (mark.screen === null) {
      problems.push(`${mark.guide}: "${mark.label}" names no screen`);
    } else if (!Object.hasOwn(GUIDE_SCREENS, mark.screen)) {
      problems.push(`${mark.guide}: "${mark.label}" names unknown screen "${mark.screen}"`);
    } else {
      byScreen.set(mark.screen, [...(byScreen.get(mark.screen) ?? []), mark]);
    }
  }

  for (const [screenName, screenMarks] of byScreen) {
    const screen: GuideScreen = GUIDE_SCREENS[screenName as keyof typeof GUIDE_SCREENS];
    const { context, page } = await openGuideScreen(browser, screen);
    try {
      for (const mark of screenMarks) {
        if (!(await isLabelOnScreen(page, mark))) {
          problems.push(`${mark.guide}: "${mark.label}" is not on screen "${screenName}"`);
        }
      }
    } finally {
      await context.close();
    }
  }
  return problems;
}
