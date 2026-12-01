import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test, expect, type Page } from '@playwright/test';
import { footerProblems } from '../scripts/release-check.ts';
import { readLabelMarks } from './support/guide-labels.ts';
import { printToPdf, type PrintedPdf } from './support/print.ts';

const ROOT = resolve(import.meta.dirname, '..');
const GUIDE = resolve(ROOT, 'guides/teacher-guide.html');
const QUICK_START = resolve(ROOT, 'guides/quick-start.html');
const OUTPUT = resolve(ROOT, 'e2e-output');
const FOOTER = 'Safe Hands Log | Teacher Guide';
const MARGIN_TOP_PT = 738;
// The Quick Start keeps guide.css's 0.5in page margin, so its body text legitimately reaches y 749.
const QUICK_START_MARGIN_TOP_PT = 756;

const EXPECTED_TEXT = [
  'Safe Hands Log',
  'Teacher Guide',
  'The Quick Start sheet will help you set up Safe Hands Log. The Illustrated Instructions show you where to click, and the FAQ helps you find and move your files. Use this guide when deciding what to record, working with other staff, or preparing for a meeting.',
  'Choose how to record episodes',
  'Computer or clipboard. Enter episodes directly on the computer, or jot them down on a staff recording sheet and enter them later. When you log and make the report on the same computer, there’s no file to send between devices. Each Staff Recording sheet has five episode rows. Use the back for notes. Write the episode number beside a note on the back so you can match it to the right box.',
  'Phone. Enter episodes as they happen. The report is part of the app, so you can make and show it on the same phone. If you’d like to use your own phone for student records, check with your school about where to keep and transfer the files.',
  'Agree on what counts as one episode',
  'Describe hitting in words another adult could use to identify it, such as “striking another person with an open hand or fist.” Agree on what falls outside your definition, such as an accidental bump or a high five. Decide how you’ll recognize the end of an episode. For example, the student might leave the situation and settle into another activity. Use the program’s default description if it fits, or save your team’s wording in What counts as one episode? on the student’s Staff recording sheet screen.',
  'Record hitting',
  'Record one entry for the whole episode, even if the student hits several times. If a student hits twice while waiting for a turn and then asks for help in the same situation, mark both Hit and Used a skill in that entry. Start a new entry when the first situation has ended and another one begins later.',
  'Record skill use',
  'Watch for the skill in the kinds of challenging situations you’re monitoring. If the student asks for space while classmates crowd the lunch line and doesn’t hit, record Used a skill. Keep planned rehearsals separate from the episode counts so the report shows what the student did during actual episodes. If the student tries several skills during one episode, enter the main one your team is watching for. You can mention another skill in Teacher comments on the report screen if it would help the family.',
  'Work with other staff',
  'Choose a skill the student can use in the moment',
  'One skill is enough to start. Choose something you can teach and staff can recognize. Ask for a turn might fit a playground game. Show a break card might fit a student who has trouble finding words when a task feels hard. Tell staff what using the skill looks or sounds like, and when they can give a brief reminder. If you add, rename, or remove a skill, earlier entries keep the wording you saved when you recorded them.',
  'Hand off the staff recording sheet',
  'Before another adult covers recess, lunch, or another activity, check that the sheet has the correct student label and skills. Point out what counts as one episode and where to return the sheet. Each row has its own setting choices. Check one setting, one event, and Hit, one skill, or both if both happened. Walk through one example with hitting and one with skill use alone. Ask staff to record successful skill use even when the activity continues smoothly.',
  'If you have a chance to check in with the student, you might ask, “Was there a tricky moment today? What did you do?” You can jot down what the student says on the back of the Staff Recording sheet, alongside any other notes from staff or the teacher. Label it “Student said” so it’s clear which details came from the student.',
  'Enter paper observations later',
  'Check whether someone has already logged the episode. On the Record an episode screen, choose the setting and use Change time to enter when it actually happened. For What happened just before?, record what staff saw at the start of the episode. Choose Unknown when no one saw what came just before. Keep paper notes with your school’s student records and summarize any detail that would help the family in Teacher comments on the report screen.',
  'Using the report at a family or team meeting',
  'Read the report in context',
  'Start with the Skills section. The teaching list shows what the student is working on. The table shows where and when someone recorded a skill attempt. If the goals changed, you may see an earlier skill in the table and a newer goal in the teaching list. The table shows the attempts someone entered. A student may also have used a skill in a moment no one saw or logged.',
  'The totals and graphs count recorded episodes. Before comparing weeks, consider attendance, who was available to observe, and how often the student took part in the activities. If a day or time stands out, ask what usually happens then. If both a setting and a preceding event stand out, use Setting and what happened just before on the report screen to see whether they occurred together. Use that pattern to decide what to observe or support next.',
  'Start with the skill and agree on one next step',
  'Open with what the student is learning. “We’re helping John ask for help when waiting gets hard. At recess, we recorded one time he asked for help without hitting and another time he tried asking for help in an episode that included hitting.”',
  'Share one pattern and invite the family’s perspective. “Several entries came after waiting for a turn during playground games. Are there times when asking for help is easier for John? What words or signals work at home?”',
  'Agree on something to try and when to check back. “Before the next game, we’ll remind John how to ask for help. Over the next week, we’ll watch for when he tries it. At our next check-in, we’ll look at what happened.”',
  'Before sharing, check the student name or label and the dates. Check Include teacher comments and use Teacher comments for a short note about the plan. Check Include individual entries in print if the team needs to review specific episodes.',
];

const mark = (label: string, match: 'exact' | 'contains', screen: string) => ({
  guide: 'teacher-guide.html',
  label,
  match,
  screen,
});

const EXPECTED_MARKS = [
  mark('What counts as one episode?', 'exact', 'staff-sheet'),
  mark('Staff recording sheet', 'exact', 'student'),
  mark('Hit', 'exact', 'record-computer'),
  mark('Used a skill', 'exact', 'record-computer'),
  mark('Used a skill', 'exact', 'record-computer'),
  mark('Teacher comments', 'exact', 'report-comments'),
  mark('Record an episode', 'contains', 'record-computer'),
  mark('Change time', 'exact', 'record-computer'),
  mark('What happened just before?', 'exact', 'record-computer'),
  mark('Unknown', 'exact', 'record-computer'),
  mark('Teacher comments', 'exact', 'report-comments'),
  mark('Skills', 'contains', 'report'),
  mark('Setting and what happened just before', 'exact', 'report'),
  mark('Include teacher comments', 'exact', 'report-comments'),
  mark('Teacher comments', 'exact', 'report-comments'),
  mark('Include individual entries in print', 'exact', 'report-comments'),
];

const FORBIDDEN = [
  'Logging for',
  'data-entry page',
  'staff recording sheet section',
  'report page',
  'CSV',
  'incident',
  'collapse',
];

async function openGuide(page: Page, path: string): Promise<void> {
  await page.goto(pathToFileURL(path).href, { waitUntil: 'load' });
}

function bodyText(pdf: PrintedPdf, index: number): string {
  return pdf.pageText[index]
    .filter((run) => run.y <= MARGIN_TOP_PT)
    .map((run) => run.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

test.describe('Teacher Guide', () => {
  test('holds the original sections and paragraphs in order, with the rebuilt app’s wording', async ({
    page,
  }) => {
    await openGuide(page, GUIDE);
    const texts = await page.$$eval(
      'body h1, body .guide-subtitle, body h2, body h3, body p',
      (els) => els.map((el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim()),
    );
    expect(texts).toEqual(EXPECTED_TEXT);
  });

  test('marks exactly the on-screen labels it names, each with its screen', async ({ page }) => {
    const marks = await readLabelMarks(page, GUIDE);
    expect(marks).toEqual(EXPECTED_MARKS);
  });

  test('does not describe layout or wording the rebuild dropped', async ({ page }) => {
    await openGuide(page, GUIDE);
    const text = ((await page.locator('body').textContent()) ?? '').toLowerCase();
    for (const phrase of FORBIDDEN) expect(text, phrase).not.toContain(phrase.toLowerCase());
  });

  test('has no script and links only the shared stylesheet', async ({ page }) => {
    await openGuide(page, GUIDE);
    expect(await page.locator('script').count()).toBe(0);
    const links = await page.$$eval('link', (els) => els.map((el) => el.getAttribute('href')));
    expect(links).toEqual(['guide.css']);
  });

  test('prints as three letter pages that start at the section breaks', async ({ page }) => {
    mkdirSync(OUTPUT, { recursive: true });
    await openGuide(page, GUIDE);
    const pdf = await printToPdf(page, resolve(OUTPUT, 'teacher-guide.pdf'), {
      printBackground: true,
    });
    expect(pdf.pageCount).toBe(3);
    expect(pdf.pageSizesPt).toEqual(Array(3).fill({ width: 612, height: 792 }));
    expect(bodyText(pdf, 0)).toMatch(/^Safe Hands Log Teacher Guide /);
    expect(bodyText(pdf, 1).startsWith('Work with other staff')).toBe(true);
    expect(bodyText(pdf, 2).startsWith('Using the report at a family or team meeting')).toBe(true);
  });

  test('the printed Teacher Guide carries the running footer on every page', async ({ page }) => {
    await openGuide(page, GUIDE);
    const pdf = await printToPdf(page, undefined, { printBackground: true });
    expect(footerProblems('teacher-guide.pdf', pdf.pageText, FOOTER)).toEqual([]);
  });

  test('the printed Quick Start has no text in its bottom margin', async ({ page }) => {
    await openGuide(page, QUICK_START);
    const pdf = await printToPdf(page, undefined, { printBackground: true });
    const inMargin = pdf.pageText.flatMap((runs) =>
      runs.filter((run) => run.y > QUICK_START_MARGIN_TOP_PT),
    );
    expect(inMargin).toEqual([]);
  });
});
