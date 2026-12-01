// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const html = readFileSync(
  resolve(import.meta.dirname, '../guides/illustrated-instructions.html'),
  'utf8',
);
const doc = new DOMParser().parseFromString(html, 'text/html');
const collapse = (value: string) => value.replace(/\s+/g, ' ').trim();
const sections = [...doc.querySelectorAll('.illus-page')];

describe('Illustrated Instructions', () => {
  it('has the eight pages in order', () => {
    expect(
      sections.map((s) => collapse(s.querySelector('.illus-title')?.textContent ?? '')),
    ).toEqual([
      'Meet the Students screen',
      "The student's page",
      'Record an episode',
      'Skills',
      'Print a staff recording sheet',
      'Download and restore',
      "Open a student's report",
      'Print or save the report',
    ]);
  });

  it.each(sections.map((s, i) => [i + 1, s] as const))(
    'page %i has one kicker, one intro, one footnote and a figure with a callout',
    (_n, section) => {
      const kickers = section.querySelectorAll('.illus-kicker');
      expect(kickers).toHaveLength(1);
      expect(collapse(kickers[0].textContent ?? '')).toBe('Safe Hands Log');
      expect(section.querySelectorAll('.illus-intro')).toHaveLength(1);
      const footnotes = section.querySelectorAll('.illus-footnote');
      expect(footnotes).toHaveLength(1);
      expect(collapse(footnotes[0].textContent ?? '')).toBe(
        'Illustration based on the Safe Hands Log screens. The example uses a pretend student.',
      );
      expect(section.querySelectorAll('figure.illus .callout').length).toBeGreaterThan(0);
    },
  );

  it("shows in each figure only the capture of that figure's screen", () => {
    const figures = [...doc.querySelectorAll('figure.illus')];
    expect(figures.length).toBeGreaterThanOrEqual(sections.length);
    for (const figure of figures) {
      const screen = figure.getAttribute('data-screen');
      expect(screen, 'figure names its screen').toBeTruthy();
      const images = [...figure.querySelectorAll('img')];
      expect(images.map((img) => img.getAttribute('src'))).toEqual([`screenshots/${screen}.png`]);
    }
    expect(doc.querySelectorAll('img').length).toBe(
      doc.querySelectorAll('figure.illus img').length,
    );
  });

  it('points every callout at an anchor on one of right, above or below', () => {
    const callouts = [...doc.querySelectorAll('.callout')];
    expect(callouts.length).toBeGreaterThan(0);
    for (const callout of callouts) {
      expect(callout.getAttribute('data-anchor'), 'data-anchor').toBeTruthy();
      expect(['right', 'above', 'below']).toContain(callout.getAttribute('data-side'));
      expect(callout.parentElement?.matches('figure.illus')).toBe(true);
    }
  });

  it('has no script and no coordinates in the source', () => {
    expect(doc.querySelectorAll('script')).toHaveLength(0);
    expect(html).not.toMatch(/style="[^"]*(left|top)\s*:/);
  });

  describe('wording carried over from the original', () => {
    const text = collapse(doc.body.textContent ?? '');
    it.each([
      "Choose what happened just before the episode began. If a peer interaction came first and the student hit again after an adult corrected them, record the peer interaction. Choose Adult gave a direction or correction when that's what happened just before the episode began.",
      'Use one row per episode. Check the setting and what happened just before, then mark Hit, one skill, or both if both happened. Write notes on the back with the episode number. If another adult will use the sheet, point out which skills to watch for and where to return it.',
      'Open the file app on your phone. On a Samsung Galaxy, open My Files → Downloads. On an iPhone, open Files and look in Downloads.',
      'Use a label such as Student A for privacy. If your school allows it, you can use a name, nickname, initials, or school student ID.',
      'Choose Hit, Used a skill, or both. Record skill use even when there was no hitting.',
      'Keep the wording in the box or select it and type your own. Choose Save episode description to reuse it.',
      'When you tap Used a skill, choose the main skill the student used during the episode.',
      "For a formal report, use the student's actual name. The full name appears at the top. Leave both fields blank to use the label you gave the student.",
      'Use From and Through, or select Show all dates for the whole log.',
      'Print report opens Print Preview. Save printable copy saves a web page you can reopen in your browser and print later.',
      'Check the box to type a note. Leave it blank for three lines you can write on after printing.',
      'In Print Preview, choose your printer for paper, or choose Save to PDF or Print to PDF to save a PDF.',
      'Want paper or a PDF?',
    ])('includes "%s"', (passage) => {
      expect(text).toContain(passage);
    });
  });

  describe('report pages', () => {
    const open = sections[6];
    const paper = sections[7];
    const marksIn = (root: Element | undefined, screen: string) =>
      [...(root?.querySelectorAll('[data-ui]') ?? [])]
        .filter((el) => el.closest('[data-screen]')?.getAttribute('data-screen') === screen)
        .map(
          (el) =>
            `${el.getAttribute('data-ui') === 'contains' ? '~' : '='}${collapse(el.textContent ?? '')}`,
        );
    const anchorsOf = (section: Element | undefined) =>
      [...(section?.querySelectorAll('figure.illus .callout') ?? [])].map((c) =>
        c.getAttribute('data-anchor'),
      );

    it.each([
      ['report-open', open, ['title', 'names', 'dates']],
      ['report-paper', paper, ['save-copy', 'comments', 'entries', 'comments-field', 'help']],
    ] as const)(
      'pictures %s with its capture and its callout anchors',
      (screen, section, anchors) => {
        const figures = section?.querySelectorAll('figure.illus') ?? [];
        expect(figures).toHaveLength(1);
        expect(figures[0].getAttribute('data-screen')).toBe(screen);
        expect(figures[0].querySelector('img')?.getAttribute('src')).toBe(
          `screenshots/${screen}.png`,
        );
        expect(anchorsOf(section)).toEqual(anchors);
      },
    );

    it('marks the labels named in the report-open page on the screens they appear on', () => {
      expect(marksIn(open, 'report-open')).toEqual(
        expect.arrayContaining([
          '~Report for',
          '~Back to Student A',
          '=From',
          '=Through',
          '=Show all dates',
        ]),
      );
      expect(marksIn(open, 'students-list')).toEqual(
        expect.arrayContaining(['=Report', '=Restore from a downloaded file']),
      );
      expect(marksIn(open, 'student')).toEqual(expect.arrayContaining(['=Report']));
    });

    it('marks the labels named in the report-paper page on the report screen', () => {
      expect(marksIn(paper, 'report-paper')).toEqual(
        expect.arrayContaining([
          '=Print report',
          '=Save printable copy',
          '=Include teacher comments',
          '=Teacher comments',
          '=Include individual entries in print',
          '~Look in Downloads for',
        ]),
      );
    });

    it('never tells the reader to choose a CSV or data file in the report', () => {
      expect(open).toBeDefined();
      expect(paper).toBeDefined();
      const text = collapse(`${open?.textContent} ${paper?.textContent}`);
      for (const word of ['csv', 'Choose File', 'data file', 'No-Hitting', 'incident']) {
        expect(text.toLowerCase()).not.toContain(word.toLowerCase());
      }
    });
  });
});
