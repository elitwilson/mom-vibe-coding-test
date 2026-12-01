import { test, expect } from '@playwright/test';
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
