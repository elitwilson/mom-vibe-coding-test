import { describe, it, expect } from 'vitest';
import {
  anchorFractions,
  boxWithin,
  contrastWithWhite,
  illustrationProblems,
  layoutFigure,
  type Box,
  type CalloutInput,
  type CapturedScreen,
  type PageGeometry,
} from './illustration-layout.ts';

const box = (left: number, top: number, width: number, height: number): Box => ({
  left,
  top,
  width,
  height,
});

describe('anchorFractions', () => {
  it('expresses an element box as fractions of the crop rectangle', () => {
    expect(anchorFractions(box(100, 50, 400, 200), box(200, 100, 100, 50))).toEqual({
      left: 0.25,
      top: 0.25,
      right: 0.5,
      bottom: 0.5,
    });
  });
});

describe('boxWithin', () => {
  const outer = box(0, 0, 100, 100);

  it('accepts a box inside the outer box', () => {
    expect(boxWithin(outer, box(10, 10, 80, 80))).toBe(true);
  });

  it('rejects a box that sticks out unless the overhang is within the tolerance', () => {
    const inner = box(-1, 10, 50, 50);
    expect(boxWithin(outer, inner)).toBe(false);
    expect(boxWithin(outer, inner, 1)).toBe(true);
    expect(boxWithin(outer, box(-1.5, 10, 50, 50), 1)).toBe(false);
  });
});

describe('contrastWithWhite', () => {
  it('is 1 for white and at least 3 for the primary colour', () => {
    expect(contrastWithWhite([255, 255, 255])).toBe(1);
    expect(contrastWithWhite([31, 107, 67])).toBeGreaterThanOrEqual(3);
  });
});

describe('layoutFigure', () => {
  // Image 400 px wide of a 1000 x 500 capture, so it is 200 px tall.
  const screen: CapturedScreen = {
    width: 1000,
    height: 500,
    anchors: {
      a: { left: 0.2, right: 0.4, top: 0.4, bottom: 0.6 }, // x 80..160, y 80..120 (centre 100)
      b: { left: 0.2, right: 0.4, top: 0.42, bottom: 0.62 }, // centre 110
      far: { left: 0.84, right: 0.94, top: 0.1, bottom: 0.2 }, // centre x 356
      far2: { left: 0.94, right: 1, top: 0.1, bottom: 0.2 }, // centre x 388
      near: { left: 0.0, right: 0.02, top: 0.1, bottom: 0.2 }, // centre x 4
    },
  };
  const layout = (callouts: CalloutInput[], figureWidth = 700) =>
    layoutFigure({ figureWidth, imageWidth: 400, screen, callouts });
  const right = (anchor: string, height = 60, width = 250): CalloutInput => ({
    anchor,
    side: 'right',
    width,
    height,
  });
  const above = (anchor: string, height: number, width = 200): CalloutInput => ({
    anchor,
    side: 'above',
    width,
    height,
  });
  const below = (anchor: string, height: number, width = 200): CalloutInput => ({
    anchor,
    side: 'below',
    width,
    height,
  });

  it('centres a right callout on its anchor, flush with the figure edge, with the arrow from the anchor edge', () => {
    const [placed] = layout([right('a')]).callouts;
    expect(placed.box).toEqual(box(450, 70, 250, 60));
    expect(placed.line).toEqual({ x1: 160, y1: 100, x2: 450, y2: 100 });
  });

  it('stacks right callouts with an 8 px gap in anchor order when their anchors are 10 px apart', () => {
    const { callouts } = layout([right('b'), right('a')]);
    const [b, a] = callouts;
    expect(a.box.top).toBe(70);
    expect(b.box.top).toBe(a.box.top + a.box.height + 8);
  });

  it('returns callouts in input order', () => {
    const { callouts } = layout([right('b'), above('far', 40), right('a'), below('a', 30)]);
    expect(callouts.map((c) => `${c.side}:${c.anchor}`)).toEqual([
      'right:b',
      'above:far',
      'right:a',
      'below:a',
    ]);
  });

  it('makes the image top the tallest above callout plus 18 and bottom-aligns the above callouts 18 px over the image', () => {
    const result = layout([above('a', 40), above('far', 70)]);
    expect(result.imageTop).toBe(88);
    expect(result.imageHeight).toBe(200);
    for (const c of result.callouts) expect(c.box.top + c.box.height).toBe(70);
  });

  it('has no band above the image when no callout is above', () => {
    expect(layout([right('a')]).imageTop).toBe(0);
  });

  it('shifts below callouts left so the last one ends at the figure edge, keeping 8 px gaps', () => {
    const result = layout([below('far', 40), below('far2', 40)], 500);
    // Both anchors' desired spread would run past x = 500.
    const [first, second] = result.callouts;
    expect(second.box.left + second.box.width).toBe(500);
    expect(second.box.left - (first.box.left + first.box.width)).toBe(8);
  });

  it('places below callouts 18 px under the image', () => {
    const [placed] = layout([below('a', 40)]).callouts;
    expect(placed.box.top).toBe(200 + 18);
  });

  it('starts each arrow on its anchor edge and ends it on the callout box edge', () => {
    const result = layout([right('a'), above('far', 40), below('a', 30)]);
    const [r, ab, be] = result.callouts;
    const top = result.imageTop;
    // right: from the anchor's right edge to the box's left edge
    expect(r.line.x1).toBe(160);
    expect(r.line.x2).toBe(r.box.left);
    expect(r.line.y2).toBeGreaterThanOrEqual(r.box.top);
    expect(r.line.y2).toBeLessThanOrEqual(r.box.top + r.box.height);
    // above: from the anchor's top edge to the box's bottom edge
    expect(ab.line.y1).toBe(top + 20);
    expect(ab.line.x1).toBe(356);
    expect(ab.line.y2).toBe(ab.box.top + ab.box.height);
    expect(ab.line.x2).toBeGreaterThanOrEqual(ab.box.left);
    expect(ab.line.x2).toBeLessThanOrEqual(ab.box.left + ab.box.width);
    // below: from the anchor's bottom edge to the box's top edge
    expect(be.line.y1).toBe(top + 120);
    expect(be.line.y2).toBe(be.box.top);
    expect(be.line.x2).toBeGreaterThanOrEqual(be.box.left);
    expect(be.line.x2).toBeLessThanOrEqual(be.box.left + be.box.width);
  });

  it('keeps an arrow end on the box when the anchor is near the figure corner', () => {
    const [placed] = layout([above('near', 40)]).callouts;
    expect(placed.box.left).toBe(0);
    expect(placed.line.x1).toBe(4);
    expect(placed.line.x2).toBe(12);
  });

  it('is as tall as the image when the callouts are shorter', () => {
    expect(layout([right('a')]).height).toBe(200);
  });

  it('is as tall as the right-hand stack when it runs past the image', () => {
    const result = layout([right('a', 150), right('b', 150)]);
    const bottom = result.callouts[1].box.top + 150;
    expect(bottom).toBeGreaterThan(200);
    expect(result.height).toBe(bottom);
  });

  it('is as tall as the band of below callouts', () => {
    expect(layout([below('a', 40)]).height).toBe(200 + 18 + 40);
  });

  it('adds the above band to the image height', () => {
    expect(layout([above('a', 40)]).height).toBe(58 + 200);
  });
});

describe('illustrationProblems', () => {
  const TITLE = 'Record an episode';
  const validPage = (): PageGeometry => ({
    title: TITLE,
    page: box(0, 0, 672, 907),
    figures: [
      {
        screen: 'skills',
        figure: box(0, 100, 672, 300),
        image: box(0, 140, 400, 200),
        capturedWidth: 600,
        anchors: {
          save: { left: 0.2, right: 0.4, top: 0.4, bottom: 0.6 }, // x 80..160, y 220..260
          skill: { left: 0.2, right: 0.4, top: 0.45, bottom: 0.55 }, // y 230..250
        },
        callouts: [
          {
            anchor: 'save',
            box: box(450, 210, 222, 60),
            tip: { x: 160, y: 240 },
            end: { x: 450, y: 240 },
          },
        ],
      },
    ],
    blocks: [
      { kind: 'intro', box: box(0, 40, 672, 30) },
      { kind: 'help', box: box(0, 420, 672, 80) },
      { kind: 'footnote', box: box(0, 860, 672, 20) },
    ],
    colours: [
      { what: 'callout border', rgb: [31, 107, 67] },
      { what: 'connector', rgb: [31, 107, 67] },
    ],
  });

  it('reports nothing for valid geometry', () => {
    expect(illustrationProblems([validPage()])).toEqual([]);
  });

  it('reports callout boxes that overlap, naming the page, screen and both anchors', () => {
    const page = validPage();
    page.figures[0].callouts.push({
      anchor: 'skill',
      box: box(450, 250, 222, 60),
      tip: { x: 160, y: 240 },
      end: { x: 450, y: 280 },
    });
    const problems = illustrationProblems([page]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(TITLE);
    expect(problems[0]).toContain('skills');
    expect(problems[0]).toContain('save');
    expect(problems[0]).toContain('skill');
  });

  it('reports a callout that overlaps its image', () => {
    const page = validPage();
    page.figures[0].callouts[0].box = box(380, 210, 222, 60);
    const problems = illustrationProblems([page]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(TITLE);
    expect(problems[0]).toContain('skills');
    expect(problems[0]).toContain('save');
  });

  it('reports a callout that sticks out of its figure', () => {
    const page = validPage();
    page.figures[0].callouts[0].box = box(500, 210, 222, 60);
    const problems = illustrationProblems([page]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(TITLE);
    expect(problems[0]).toContain('save');
  });

  it('reports a block that lies outside its page', () => {
    const page = validPage();
    page.blocks[2].box = box(0, 900, 672, 20);
    const problems = illustrationProblems([page]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(TITLE);
    expect(problems[0]).toContain('footnote');
  });

  it('reports blocks that overlap each other', () => {
    const page = validPage();
    page.blocks[1].box = box(0, 390, 672, 80);
    const problems = illustrationProblems([page]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(TITLE);
    expect(problems[0]).toContain('help');
  });

  it('reports an arrow tip 3 px outside the element it explains', () => {
    const page = validPage();
    page.figures[0].callouts[0].tip = { x: 163, y: 240 };
    const problems = illustrationProblems([page]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(TITLE);
    expect(problems[0]).toContain('skills');
    expect(problems[0]).toContain('save');
  });

  it('accepts an arrow tip within 2 px of the element', () => {
    const page = validPage();
    page.figures[0].callouts[0].tip = { x: 161.5, y: 240 };
    expect(illustrationProblems([page])).toEqual([]);
  });

  describe('arrows that run across other elements', () => {
    // Anchor "other" sits on the image at x 200..240, y 220..260, level with the "save" arrow.
    const withOther = (top: number, bottom: number): PageGeometry => {
      const page = validPage();
      page.figures[0].anchors.other = { left: 0.5, right: 0.6, top, bottom };
      return page;
    };

    it('reports an arrow whose line crosses another anchor, naming the arrow and the crossed anchor', () => {
      const problems = illustrationProblems([withOther(0.4, 0.6)]);
      expect(problems).toHaveLength(1);
      expect(problems[0]).toContain(TITLE);
      expect(problems[0]).toContain('skills');
      expect(problems[0]).toContain('save');
      expect(problems[0]).toContain('other');
    });

    it('accepts an arrow that passes clear of every other anchor', () => {
      expect(illustrationProblems([withOther(0.8, 0.9)])).toEqual([]);
    });

    it('accepts an arrow into an anchor that contains or is contained by another anchor', () => {
      // "skill" sits inside "save" in the valid page; the arrow to "save" ends in a box holding "skill".
      expect(Object.keys(validPage().figures[0].anchors)).toEqual(['save', 'skill']);
      expect(illustrationProblems([validPage()])).toEqual([]);
    });
  });

  it('reports an image shown at scale 0.55 of its captured size', () => {
    const page = validPage();
    page.figures[0].image = box(0, 140, 330, 200);
    page.figures[0].callouts[0].tip = { x: 132, y: 240 };
    const problems = illustrationProblems([page]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(TITLE);
    expect(problems[0]).toContain('skills');
    expect(problems[0]).toContain('0.55');
  });

  it('reports a stroke colour under 3:1 contrast against white', () => {
    const page = validPage();
    page.colours[1] = { what: 'connector', rgb: [213, 222, 215] };
    const problems = illustrationProblems([page]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(TITLE);
    expect(problems[0]).toContain('connector');
  });
});
