import type { Page } from '@playwright/test';
import {
  anchorFractions,
  type Box,
  type CapturedScreen,
  type CapturedScreens,
} from '../../scripts/illustration-layout.ts';
import type { GuideScreen } from './screens.ts';

const DEFAULT_PADDING = 8;

async function pageBox(page: Page, locator: ReturnType<Page['locator']>): Promise<Box | null> {
  const box = await locator.boundingBox();
  if (!box) return null;
  const scroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }));
  return { left: box.x + scroll.x, top: box.y + scroll.y, width: box.width, height: box.height };
}

/** The union of every element the screen's crop locator matches, padded and clamped to the page, in page coordinates. */
export async function cropRect(page: Page, screen: GuideScreen): Promise<Box | null> {
  if (!screen.crop) return null;
  await page.evaluate(() => window.scrollTo(0, 0));
  const boxes: Box[] = [];
  for (const match of await screen.crop(page).all()) {
    const box = await pageBox(page, match);
    if (box) boxes.push(box);
  }
  if (boxes.length === 0) return null;
  const padding = screen.cropPadding ?? DEFAULT_PADDING;
  const size = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    height: document.documentElement.scrollHeight,
  }));
  const left = Math.max(0, Math.min(...boxes.map((b) => b.left)) - padding);
  const top = Math.max(0, Math.min(...boxes.map((b) => b.top)) - padding);
  const right = Math.min(size.width, Math.max(...boxes.map((b) => b.left + b.width)) + padding);
  const bottom = Math.min(size.height, Math.max(...boxes.map((b) => b.top + b.height)) + padding);
  return { left, top, width: right - left, height: bottom - top };
}

/** Saves the screen's picture (the padded crop, or the whole page) and measures its anchors as fractions of it. */
export async function captureScreen(
  page: Page,
  screen: GuideScreen,
  pngPath: string,
): Promise<CapturedScreen> {
  const rect = await cropRect(page, screen);
  if (!rect) {
    await page.screenshot({ path: pngPath, fullPage: true });
    const size = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
    }));
    return { ...size, anchors: {} };
  }
  const anchors: CapturedScreen['anchors'] = {};
  for (const [name, locate] of Object.entries(screen.anchors ?? {})) {
    const box = await pageBox(page, locate(page));
    if (!box) throw new Error(`anchor "${name}" has no box`);
    anchors[name] = anchorFractions(rect, box);
  }
  await page.screenshot({
    path: pngPath,
    fullPage: true,
    clip: { x: rect.left, y: rect.top, width: rect.width, height: rect.height },
  });
  return { width: rect.width, height: rect.height, anchors };
}

export async function layOutIllustrations(
  _page: Page,
  _captured: CapturedScreens,
): Promise<string[]> {
  throw new Error('not implemented');
}
