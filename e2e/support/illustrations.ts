import type { Page } from '@playwright/test';
import {
  anchorFractions,
  illustrationProblems,
  layoutFigure,
  type Box,
  type CalloutSide,
  type CapturedScreen,
  type CapturedScreens,
  type FigureGeometry,
  type FigureLayout,
  type PageGeometry,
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

interface FigureInfo {
  title: string;
  screen: string;
  imageWidth: number;
  figureWidth: number;
  wide: boolean;
  imgSrc: string;
  callouts: { anchor: string; side: string; width: number; height: number }[];
}

const SIDES: readonly string[] = ['right', 'above', 'below'];

/** Reads each figure's size and its callouts' rendered sizes, after clearing any earlier layout. */
async function measureFigures(page: Page): Promise<FigureInfo[]> {
  return page.evaluate(() => {
    for (const svg of document.querySelectorAll('svg.illus-connectors')) svg.remove();
    return [...document.querySelectorAll<HTMLElement>('figure.illus')].map((figure) => {
      figure.style.paddingTop = '';
      figure.style.height = '';
      const callouts = [...figure.querySelectorAll<HTMLElement>(':scope > .callout')];
      for (const callout of callouts) {
        callout.style.left = '';
        callout.style.top = '';
      }
      const img = figure.querySelector('img');
      return {
        title:
          figure.closest('.illus-page')?.querySelector('.illus-title')?.textContent?.trim() ?? '',
        screen: figure.getAttribute('data-screen') ?? '',
        imageWidth: img?.getBoundingClientRect().width ?? 0,
        figureWidth: figure.getBoundingClientRect().width,
        wide: figure.classList.contains('illus--wide'),
        imgSrc: img?.getAttribute('src') ?? '',
        callouts: callouts.map((callout) => {
          const box = callout.getBoundingClientRect();
          return {
            anchor: callout.getAttribute('data-anchor') ?? '',
            side: callout.getAttribute('data-side') ?? '',
            width: box.width,
            height: box.height,
          };
        }),
      };
    });
  });
}

function figureProblems(figures: FigureInfo[], captured: CapturedScreens): string[] {
  const problems: string[] = [];
  for (const fig of figures) {
    const where = `${fig.title}: figure "${fig.screen}"`;
    const screen = Object.hasOwn(captured, fig.screen) ? captured[fig.screen] : undefined;
    if (!screen) {
      problems.push(`${where} has no capture in anchors.json`);
      continue;
    }
    if (fig.imgSrc !== `screenshots/${fig.screen}.png`) {
      problems.push(`${where} shows "${fig.imgSrc}"; it must show screenshots/${fig.screen}.png`);
    }
    for (const callout of fig.callouts) {
      if (!SIDES.includes(callout.side)) {
        problems.push(
          `${where}, callout "${callout.anchor}" has data-side "${callout.side}"; it must be right, above or below`,
        );
      } else if (callout.side === 'right' && fig.wide) {
        problems.push(
          `${where}, callout "${callout.anchor}" is on the right of a wide figure; wide figures take only above and below callouts`,
        );
      }
      if (!Object.hasOwn(screen.anchors, callout.anchor)) {
        problems.push(
          `${where}, callout names anchor "${callout.anchor}" that the screen does not declare`,
        );
      }
    }
  }
  return problems;
}

/** Applies each figure's layout as inline styles and injects its arrow overlay. */
async function applyLayouts(page: Page, layouts: FigureLayout[]): Promise<void> {
  await page.evaluate((all) => {
    const NS = 'http://www.w3.org/2000/svg';
    const make = (name: string, attrs: Record<string, string | number>) => {
      const el = document.createElementNS(NS, name);
      for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
      return el;
    };
    document.querySelectorAll<HTMLElement>('figure.illus').forEach((figure, n) => {
      const layout = all[n];
      figure.style.paddingTop = `${layout.imageTop}px`;
      figure.style.height = `${layout.height}px`;
      const callouts = [...figure.querySelectorAll<HTMLElement>(':scope > .callout')];
      const svg = make('svg', {
        class: 'illus-connectors',
        'aria-hidden': 'true',
        width: figure.getBoundingClientRect().width,
        height: layout.height,
      });
      const markerId = `illus-arrow-${n}`;
      const marker = make('marker', {
        id: markerId,
        viewBox: '0 0 10 10',
        refX: 10,
        refY: 5,
        markerWidth: 9,
        markerHeight: 9,
        markerUnits: 'userSpaceOnUse',
        orient: 'auto-start-reverse',
      });
      marker.append(make('path', { d: 'M0,0 L10,5 L0,10 z' }));
      svg.append(make('defs', {}), marker);
      layout.callouts.forEach((placed, i) => {
        callouts[i].style.left = `${placed.box.left}px`;
        callouts[i].style.top = `${placed.box.top}px`;
        svg.append(
          make('line', {
            ...placed.line,
            'marker-start': `url(#${markerId})`,
          }),
        );
      });
      figure.append(svg);
    });
  }, layouts);
}

/** Measures the laid-out pages in page coordinates, for the read-back check. */
async function readBack(page: Page, captured: CapturedScreens): Promise<PageGeometry[]> {
  const pages = await page.evaluate(() => {
    const rgb = (value: string): [number, number, number] => {
      const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(value);
      return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
    };
    const rect = (el: Element) => {
      const r = el.getBoundingClientRect();
      return {
        left: r.left + window.scrollX,
        top: r.top + window.scrollY,
        width: r.width,
        height: r.height,
      };
    };
    return [...document.querySelectorAll('.illus-page')].map((section) => {
      const colours: { what: string; rgb: [number, number, number] }[] = [];
      const callout = section.querySelector('.callout');
      if (callout) {
        colours.push({
          what: 'callout border',
          rgb: rgb(getComputedStyle(callout).borderTopColor),
        });
      }
      const help = section.querySelector('.illus-help');
      if (help) {
        colours.push({ what: 'help-box border', rgb: rgb(getComputedStyle(help).borderTopColor) });
      }
      const line = section.querySelector('.illus-connectors line');
      if (line) colours.push({ what: 'connector', rgb: rgb(getComputedStyle(line).stroke) });
      return {
        title: section.querySelector('.illus-title')?.textContent?.trim() ?? '',
        page: rect(section),
        blocks: [
          ...[...section.querySelectorAll('.illus-intro')].map((el) => ({
            kind: 'intro',
            box: rect(el),
          })),
          ...[...section.querySelectorAll('.illus-help')].map((el) => ({
            kind: 'help box',
            box: rect(el),
          })),
          ...[...section.querySelectorAll('.illus-footnote')].map((el) => ({
            kind: 'footnote',
            box: rect(el),
          })),
        ],
        colours,
        figures: [...section.querySelectorAll('figure.illus')].map((figure) => {
          const origin = rect(figure.querySelector('svg.illus-connectors') ?? figure);
          const lines = [...figure.querySelectorAll('svg.illus-connectors line')];
          return {
            screen: figure.getAttribute('data-screen') ?? '',
            figure: rect(figure),
            image: rect(figure.querySelector('img')!),
            callouts: [...figure.querySelectorAll(':scope > .callout')].map((el, i) => ({
              anchor: el.getAttribute('data-anchor') ?? '',
              box: rect(el),
              tip: {
                x: origin.left + Number(lines[i]?.getAttribute('x1')),
                y: origin.top + Number(lines[i]?.getAttribute('y1')),
              },
              end: {
                x: origin.left + Number(lines[i]?.getAttribute('x2')),
                y: origin.top + Number(lines[i]?.getAttribute('y2')),
              },
            })),
          };
        }),
      };
    });
  });
  return pages.map((p) => ({
    ...p,
    figures: p.figures.map((f): FigureGeometry => ({
      ...f,
      capturedWidth: captured[f.screen]?.width ?? 0,
      anchors: captured[f.screen]?.anchors ?? {},
    })),
  }));
}

/**
 * Places every figure's callouts and arrows from the measured captures, then checks the result on the
 * real DOM. Returns the problems found; [] when every figure, arrow and page is good.
 */
export async function layOutIllustrations(
  page: Page,
  captured: CapturedScreens,
): Promise<string[]> {
  await page.emulateMedia({ media: 'print' });
  const figures = await measureFigures(page);
  const glueProblems = figureProblems(figures, captured);
  if (glueProblems.length > 0) return glueProblems;

  const layouts = figures.map((fig) =>
    layoutFigure({
      figureWidth: fig.figureWidth,
      imageWidth: fig.imageWidth,
      screen: captured[fig.screen],
      callouts: fig.callouts.map((c) => ({ ...c, side: c.side as CalloutSide })),
    }),
  );
  await applyLayouts(page, layouts);
  return illustrationProblems(await readBack(page, captured));
}
