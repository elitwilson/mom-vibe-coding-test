export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
/** Element box as fractions (0..1) of the crop rectangle. */
export interface AnchorFractions {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
export interface CapturedScreen {
  width: number;
  height: number;
  anchors: Record<string, AnchorFractions>;
}
export type CapturedScreens = Record<string, CapturedScreen>;
export type CalloutSide = 'right' | 'above' | 'below';
export interface CalloutInput {
  anchor: string;
  side: CalloutSide;
  width: number;
  height: number;
}
export interface FigureInput {
  figureWidth: number;
  imageWidth: number;
  screen: CapturedScreen;
  callouts: CalloutInput[];
}
/** (x1, y1) is the arrow tip at the anchor. */
export interface Line {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
export interface PlacedCallout {
  anchor: string;
  side: CalloutSide;
  box: Box;
  line: Line;
}
export interface FigureLayout {
  imageTop: number;
  imageHeight: number;
  height: number;
  callouts: PlacedCallout[];
}
export interface FigureGeometry {
  screen: string;
  figure: Box;
  image: Box;
  capturedWidth: number;
  anchors: Record<string, AnchorFractions>;
  callouts: {
    anchor: string;
    box: Box;
    /** Arrow end on the anchor. */
    tip: { x: number; y: number };
    /** Arrow end on the callout box. */
    end: { x: number; y: number };
  }[];
}
export interface PageGeometry {
  title: string;
  page: Box;
  figures: FigureGeometry[];
  blocks: { kind: string; box: Box }[];
  colours: { what: string; rgb: [number, number, number] }[];
}

export const MIN_SHOT_SCALE = 0.6;
export const ANCHORS_FILE = 'guides/screenshots/anchors.json';

export function anchorFractions(crop: Box, element: Box): AnchorFractions {
  return {
    left: (element.left - crop.left) / crop.width,
    top: (element.top - crop.top) / crop.height,
    right: (element.left + element.width - crop.left) / crop.width,
    bottom: (element.top + element.height - crop.top) / crop.height,
  };
}

/** True when inner lies within outer, allowing `tolerance` px on each edge. */
export function boxWithin(outer: Box, inner: Box, tolerance = 0): boolean {
  return (
    inner.left >= outer.left - tolerance &&
    inner.top >= outer.top - tolerance &&
    inner.left + inner.width <= outer.left + outer.width + tolerance &&
    inner.top + inner.height <= outer.top + outer.height + tolerance
  );
}

const GAP = 8;
const BAND_GAP = 18;
const LINE_INSET = 12;

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

interface AnchorBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
  cx: number;
  cy: number;
}

/** Spreads boxes along x in anchor order, then shifts them back inside the figure from the last one. */
function spreadAlongX(
  items: { anchor: AnchorBox; width: number }[],
  figureWidth: number,
): number[] {
  const order = items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => a.item.anchor.cx - b.item.anchor.cx || a.item.anchor.cy - b.item.anchor.cy);
  const lefts: number[] = [];
  let previousRight = -Infinity;
  for (const { item } of order) {
    const left = Math.max(item.anchor.cx - item.width / 2, previousRight + GAP, 0);
    lefts.push(left);
    previousRight = left + item.width;
  }
  const last = order.length - 1;
  if (last >= 0) {
    const overflow = lefts[last] + order[last].item.width - figureWidth;
    if (overflow > 0) lefts[last] -= overflow;
    for (let i = last - 1; i >= 0; i--) {
      const limit = lefts[i + 1] - GAP - order[i].item.width;
      if (lefts[i] > limit) lefts[i] = limit;
    }
  }
  const result: number[] = [];
  order.forEach(({ index }, position) => (result[index] = lefts[position]));
  return result;
}

export function layoutFigure(input: FigureInput): FigureLayout {
  const { figureWidth, imageWidth, screen, callouts } = input;
  const imageHeight = (imageWidth * screen.height) / screen.width;
  const aboveHeights = callouts.filter((c) => c.side === 'above').map((c) => c.height);
  const imageTop = aboveHeights.length > 0 ? Math.max(...aboveHeights) + BAND_GAP : 0;

  const anchors: AnchorBox[] = callouts.map((c) => {
    const f = screen.anchors[c.anchor];
    const left = f.left * imageWidth;
    const right = f.right * imageWidth;
    const top = imageTop + f.top * imageHeight;
    const bottom = imageTop + f.bottom * imageHeight;
    return { left, right, top, bottom, cx: (left + right) / 2, cy: (top + bottom) / 2 };
  });

  const placed: PlacedCallout[] = callouts.map((c) => ({
    anchor: c.anchor,
    side: c.side,
    box: { left: 0, top: 0, width: c.width, height: c.height },
    line: { x1: 0, y1: 0, x2: 0, y2: 0 },
  }));
  const indexesOf = (side: CalloutSide) => callouts.flatMap((c, i) => (c.side === side ? [i] : []));

  let previousBottom = -Infinity;
  for (const i of indexesOf('right').sort((a, b) => anchors[a].cy - anchors[b].cy)) {
    const a = anchors[i];
    const { width, height } = callouts[i];
    const top = Math.max(a.cy - height / 2, previousBottom + GAP, 0);
    const left = figureWidth - width;
    previousBottom = top + height;
    placed[i].box = { left, top, width, height };
    placed[i].line = {
      x1: a.right,
      y1: a.cy,
      x2: left,
      y2: clamp(a.cy, top + LINE_INSET, top + height - LINE_INSET),
    };
  }

  for (const side of ['above', 'below'] as const) {
    const indexes = indexesOf(side);
    const lefts = spreadAlongX(
      indexes.map((i) => ({ anchor: anchors[i], width: callouts[i].width })),
      figureWidth,
    );
    indexes.forEach((i, position) => {
      const a = anchors[i];
      const { width, height } = callouts[i];
      const left = lefts[position];
      const x2 = clamp(a.cx, left + LINE_INSET, left + width - LINE_INSET);
      if (side === 'above') {
        const top = imageTop - BAND_GAP - height;
        placed[i].box = { left, top, width, height };
        placed[i].line = { x1: a.cx, y1: a.top, x2, y2: top + height };
      } else {
        const top = imageTop + imageHeight + BAND_GAP;
        placed[i].box = { left, top, width, height };
        placed[i].line = { x1: a.cx, y1: a.bottom, x2, y2: top };
      }
    });
  }

  const height = Math.max(
    imageTop + imageHeight,
    ...placed.filter((p) => p.side !== 'above').map((p) => p.box.top + p.box.height),
  );
  return { imageTop, imageHeight, height, callouts: placed };
}

/** WCAG contrast ratio of a colour against white. */
export function contrastWithWhite(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luminance + 0.05);
}

const EDGE = 0.5;
const TIP_TOLERANCE = 2;
const PAGE_TOLERANCE = 1;
const MIN_CONTRAST = 3;

const overlaps = (a: Box, b: Box) =>
  a.left < b.left + b.width - EDGE &&
  b.left < a.left + a.width - EDGE &&
  a.top < b.top + b.height - EDGE &&
  b.top < a.top + a.height - EDGE;

const CROSS_INSET = 1;

/** True when the segment passes through the box (Liang-Barsky), ignoring a 1 px rim so grazing an edge is not a crossing. */
function segmentCrosses(
  from: { x: number; y: number },
  to: { x: number; y: number },
  box: Box,
): boolean {
  const left = box.left + CROSS_INSET;
  const right = box.left + box.width - CROSS_INSET;
  const top = box.top + CROSS_INSET;
  const bottom = box.top + box.height - CROSS_INSET;
  if (left >= right || top >= bottom) return false;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  let enter = 0;
  let leave = 1;
  const clip = (p: number, q: number): boolean => {
    if (p === 0) return q >= 0;
    const t = q / p;
    if (p < 0) enter = Math.max(enter, t);
    else leave = Math.min(leave, t);
    return enter <= leave;
  };
  return (
    clip(-dx, from.x - left) &&
    clip(dx, right - from.x) &&
    clip(-dy, from.y - top) &&
    clip(dy, bottom - from.y) &&
    enter <= leave
  );
}

export function illustrationProblems(pages: PageGeometry[]): string[] {
  const problems: string[] = [];
  for (const page of pages) {
    const where = `"${page.title}"`;

    const blocks = [
      ...page.figures.map((f) => ({ name: `figure "${f.screen}"`, box: f.figure })),
      ...page.blocks.map((b) => ({ name: b.kind, box: b.box })),
    ];
    blocks.forEach((block, i) => {
      if (!boxWithin(page.page, block.box, PAGE_TOLERANCE)) {
        problems.push(`${where}: the ${block.name} lies outside the page`);
      }
      for (const other of blocks.slice(i + 1)) {
        if (overlaps(block.box, other.box)) {
          problems.push(`${where}: the ${block.name} overlaps the ${other.name}`);
        }
      }
    });

    for (const fig of page.figures) {
      const scale = fig.image.width / fig.capturedWidth;
      if (scale < MIN_SHOT_SCALE - 1e-3) {
        problems.push(
          `${where}: the image in figure "${fig.screen}" is shown at scale ${scale.toFixed(2)}; it must be at least ${MIN_SHOT_SCALE}`,
        );
      }
      fig.callouts.forEach((callout, i) => {
        const name = `callout "${callout.anchor}" in figure "${fig.screen}"`;
        if (!boxWithin(fig.figure, callout.box, PAGE_TOLERANCE)) {
          problems.push(`${where}: ${name} sticks out of its figure`);
        }
        if (overlaps(callout.box, fig.image)) {
          problems.push(`${where}: ${name} overlaps the image`);
        }
        for (const other of fig.callouts.slice(i + 1)) {
          if (overlaps(callout.box, other.box)) {
            problems.push(
              `${where}: callouts "${callout.anchor}" and "${other.anchor}" in figure "${fig.screen}" overlap`,
            );
          }
        }
        const f = fig.anchors[callout.anchor];
        if (!f) {
          problems.push(`${where}: ${name} names an anchor the capture lacks`);
          return;
        }
        const element: Box = {
          left: fig.image.left + f.left * fig.image.width,
          top: fig.image.top + f.top * fig.image.height,
          width: (f.right - f.left) * fig.image.width,
          height: (f.bottom - f.top) * fig.image.height,
        };
        const tip: Box = { left: callout.tip.x, top: callout.tip.y, width: 0, height: 0 };
        if (!boxWithin(element, tip, TIP_TOLERANCE)) {
          problems.push(`${where}: the arrow for ${name} ends outside the element it explains`);
        }
        for (const [otherName, other] of Object.entries(fig.anchors)) {
          if (otherName === callout.anchor) continue;
          const otherBox: Box = {
            left: fig.image.left + other.left * fig.image.width,
            top: fig.image.top + other.top * fig.image.height,
            width: (other.right - other.left) * fig.image.width,
            height: (other.bottom - other.top) * fig.image.height,
          };
          // Anchors nested with the explained element are part of the same control, not crossed controls.
          if (boxWithin(otherBox, element, EDGE) || boxWithin(element, otherBox, EDGE)) continue;
          if (segmentCrosses(callout.tip, callout.end, otherBox)) {
            problems.push(`${where}: the arrow for ${name} runs across the element "${otherName}"`);
          }
        }
      });
    }

    for (const colour of page.colours) {
      const ratio = contrastWithWhite(colour.rgb);
      if (ratio < MIN_CONTRAST) {
        problems.push(
          `${where}: the ${colour.what} has contrast ${ratio.toFixed(2)}:1 against white; it needs at least ${MIN_CONTRAST}:1`,
        );
      }
    }
  }
  return problems;
}
