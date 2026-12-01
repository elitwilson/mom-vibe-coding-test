import { test, expect, type Locator, type Page } from '@playwright/test';
import { expectNoNetwork } from './support/app.ts';
import { GUIDE_SCREENS, openGuideScreen, type GuideScreen } from './support/screens.ts';

test.describe('guide screen list', () => {
  test('every screen in the screen list opens offline', async ({ browser }) => {
    for (const [name, screen] of Object.entries<GuideScreen>(GUIDE_SCREENS)) {
      const { context, page, record } = await openGuideScreen(browser, screen);
      try {
        if (screen.crop) await expect(screen.crop(page), `${name} crop`).toBeVisible();
        expectNoNetwork(record);
      } finally {
        await context.close();
      }
    }
  });
});

test.describe('Quick Start screens', () => {
  const states: Record<string, (page: Page) => Locator> = {
    skills: (page) => page.getByRole('heading', { name: 'Skills for Student A' }),
    'record-computer': (page) => page.getByRole('button', { name: 'Change time' }),
    'record-saved': (page) => page.getByRole('link', { name: 'Done recording' }),
    'student-downloaded': (page) => page.getByRole('status').filter({ hasText: 'Saved as' }),
  };

  for (const [name, marker] of Object.entries(states)) {
    test(`${name} opens offline in the state the guide describes`, async ({ browser }) => {
      expect(Object.hasOwn(GUIDE_SCREENS, name), `${name} is in GUIDE_SCREENS`).toBe(true);
      const { context, page, record } = await openGuideScreen(
        browser,
        GUIDE_SCREENS[name as keyof typeof GUIDE_SCREENS],
      );
      try {
        await expect(marker(page)).toBeVisible();
        expectNoNetwork(record);
      } finally {
        await context.close();
      }
    });
  }
});
