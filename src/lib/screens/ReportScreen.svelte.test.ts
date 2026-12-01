import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import ReportScreen from './ReportScreen.svelte';
import { downloadPrintableCopy } from '../browser/printable-copy';
import type { Episode, Student } from '../domain/model';

vi.mock('../browser/printable-copy', () => ({
  downloadPrintableCopy: vi.fn(() => 'Saved-File.html'),
}));

function episode(localDateTime: string, hit: boolean, skill = ''): Episode {
  return {
    id: `e-${localDateTime}`,
    setting: 'recess',
    justBefore: 'D',
    hit,
    skill,
    localDateTime,
  };
}

const EPISODES = [
  episode('2026-11-16T09:05', true),
  episode('2026-11-17T09:05', false, 'Use words'),
  episode('2026-11-18T09:05', true, 'Use words'),
];

function student(episodes: Episode[] = EPISODES, skills = ['Use words', 'Walk away']): Student {
  return { id: 's1', label: 'Student A', skills, episodeDescription: 'd', episodes };
}

const from = () => screen.getByLabelText('From') as HTMLInputElement;
const through = () => screen.getByLabelText('Through') as HTMLInputElement;
const first = () => screen.getByLabelText('First name (optional)') as HTMLInputElement;
const last = () => screen.getByLabelText('Last name (optional)') as HTMLInputElement;
// The screen's own status line is the first status region; the print help line is the second.
const screenStatus = () => screen.getAllByRole('status')[0];
const printButton = () => screen.getByRole('button', { name: 'Print report' });
const saveButton = () => screen.getByRole('button', { name: 'Save printable copy' });
const entriesBox = () =>
  screen.getByRole('checkbox', { name: 'Include individual entries in print' }) as HTMLInputElement;
const printRoot = () => document.querySelector('[data-print-root]') as HTMLElement;
const type = (el: HTMLElement, value: string) => fireEvent.input(el, { target: { value } });
const h2Names = () =>
  screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent?.trim() ?? '');
const count = (label: string) =>
  screen.getByText(label).closest('li')?.textContent?.replace(/\s+/g, ' ').trim();

describe('ReportScreen header and status', () => {
  it('shows the report heading and a back link to the student page', () => {
    render(ReportScreen, { student: student() });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Report for Student A' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Student A' })).toHaveAttribute(
      'href',
      '#/students/s1',
    );
  });

  it('shows the given back link instead of the default', () => {
    render(ReportScreen, {
      student: student(),
      back: { href: '#/', label: 'Back to students' },
    });
    expect(screen.getByRole('link', { name: 'Back to students' })).toHaveAttribute('href', '#/');
    expect(screen.queryByRole('link', { name: 'Back to Student A' })).toBeNull();
  });

  it('shows the status text in the status line', () => {
    render(ReportScreen, { student: student(), status: 'Showing a pretend log.' });
    expect(screenStatus()).toHaveTextContent('Showing a pretend log.');
  });

  it('keeps an empty status line when no status is given', () => {
    render(ReportScreen, { student: student() });
    expect(screenStatus()).toBeEmptyDOMElement();
  });
});

describe('ReportScreen for a student with no episodes', () => {
  it('offers to record an episode and shows no controls or report', () => {
    render(ReportScreen, { student: student([]) });
    expect(
      screen.getByText('No episodes have been recorded for Student A yet.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Record an episode' })).toHaveAttribute(
      'href',
      '#/students/s1/record',
    );
    expect(screen.queryByLabelText('From')).toBeNull();
    expect(screen.queryByLabelText('First name (optional)')).toBeNull();
    expect(screen.queryByText(/· Summary/)).toBeNull();
  });
});

describe('ReportScreen print help line', () => {
  const printHelp = () => screen.getAllByRole('status')[1];
  const redraws: [string, () => Promise<unknown>][] = [
    ['typing in First name', () => type(first(), 'Sam')],
    ['typing in Last name', () => type(last(), 'Lee')],
    ['changing From', () => type(from(), '2026-11-17')],
    ['changing Through', () => type(through(), '2026-11-17')],
    [
      'pressing Show all dates',
      () => fireEvent.click(screen.getByRole('button', { name: 'Show all dates' })),
    ],
  ];

  async function printWithHelp() {
    const original = window.print;
    window.print = vi.fn();
    await fireEvent.click(printButton());
    window.print = original;
    expect(printHelp().textContent).not.toBe('');
  }

  it.each(redraws)('clears the help line when %s redraws the report', async (_name, redraw) => {
    render(ReportScreen, { student: student() });
    await printWithHelp();
    await redraw();
    expect(printHelp().textContent?.trim()).toBe('');
  });

  it('keeps the help line when the print checkboxes or the comments field change', async () => {
    render(ReportScreen, { student: student() });
    await printWithHelp();
    const before = printHelp().textContent;
    await fireEvent.click(screen.getByRole('checkbox', { name: 'Include teacher comments' }));
    await type(screen.getByRole('textbox', { name: 'Teacher comments' }), 'Nice week');
    await fireEvent.click(entriesBox());
    expect(printHelp().textContent).toBe(before);
  });
});

describe('ReportScreen controls', () => {
  it('opens with the first and last episode dates and empty name fields', () => {
    render(ReportScreen, { student: student() });
    expect(from().value).toBe('2026-11-16');
    expect(through().value).toBe('2026-11-18');
    expect(first().value).toBe('');
    expect(last().value).toBe('');
    expect(first()).toHaveAttribute('autocomplete', 'off');
    expect(last()).toHaveAttribute('autocomplete', 'off');
  });

  it('shows the report sections in order with the chart note after the next-week section', () => {
    render(ReportScreen, { student: student() });
    expect(h2Names()).toEqual([
      'Student A · Summary',
      'Skills Student A is working on',
      'What to try next week',
      'Day of the week',
      'Time of day',
      'Setting or activity',
      'What happened just before',
    ]);
    const summaries = Array.from(document.querySelectorAll('summary')).map((s) =>
      s.textContent?.trim(),
    );
    expect(summaries).toEqual(['Setting and what happened just before', 'Individual entries']);
    const nextWeek = screen.getByRole('heading', { name: 'What to try next week' });
    const note = screen.getByText(/A zero means no episodes were logged/);
    const day = screen.getByRole('heading', { name: 'Day of the week' });
    expect(nextWeek.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(note.compareDocumentPosition(day) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('leaves out the skills section when the student has no skills', () => {
    render(ReportScreen, { student: student(EPISODES, []) });
    expect(h2Names()).not.toContain('Skills Student A is working on');
    expect(h2Names()).toContain('What to try next week');
  });

  it('shows the empty-range message with controls when the range holds no episodes', async () => {
    render(ReportScreen, { student: student() });
    await type(from(), '2026-12-01');
    await type(through(), '2026-12-05');
    expect(screen.getByText('No entries in this date range')).toBeInTheDocument();
    expect(screen.queryByText(/· Summary/)).toBeNull();
    expect(from()).toBeInTheDocument();
    expect(through()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show all dates' })).toBeInTheDocument();
  });

  it('asks for an end date on or after the start date when From is after Through', async () => {
    render(ReportScreen, { student: student() });
    await type(from(), '2026-11-18');
    await type(through(), '2026-11-16');
    expect(screen.getByText('Choose an end date on or after the start date')).toBeInTheDocument();
    expect(screen.queryByText(/· Summary/)).toBeNull();
    expect(from()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show all dates' })).toBeInTheDocument();
  });

  it('narrows the counts to the chosen range and Show all dates restores the defaults', async () => {
    render(ReportScreen, { student: student() });
    expect(count('Logged episodes')).toBe('3 Logged episodes');
    await type(from(), '2026-11-17');
    expect(count('Logged episodes')).toBe('2 Logged episodes');
    await fireEvent.click(screen.getByRole('button', { name: 'Show all dates' }));
    expect(from().value).toBe('2026-11-16');
    expect(through().value).toBe('2026-11-18');
    expect(count('Logged episodes')).toBe('3 Logged episodes');
  });

  it('treats a cleared date field as unbounded on that side', async () => {
    render(ReportScreen, { student: student() });
    await type(from(), '2026-11-17');
    await type(from(), '');
    expect(count('Logged episodes')).toBe('3 Logged episodes');
  });
});

describe('ReportScreen names', () => {
  it('uses first and last names in the summary heading and the first name in the skills heading', async () => {
    render(ReportScreen, { student: student() });
    await type(first(), 'Pat');
    await type(last(), 'Lee');
    expect(h2Names()).toContain('Pat Lee · Summary');
    expect(h2Names()).toContain('Skills Pat is working on');
  });

  it('uses only the last name in the summary heading and the label in the skills heading', async () => {
    render(ReportScreen, { student: student() });
    await type(last(), 'Lee');
    expect(h2Names()).toContain('Lee · Summary');
    expect(h2Names()).toContain('Skills Student A is working on');
  });

  it('starts with empty name fields and the default range each time it mounts', async () => {
    const view = render(ReportScreen, { student: student() });
    await type(first(), 'Pat');
    await type(from(), '2026-11-17');
    view.unmount();
    render(ReportScreen, { student: student() });
    expect(first().value).toBe('');
    expect(from().value).toBe('2026-11-16');
  });
});

describe('ReportScreen live data', () => {
  const later = [...EPISODES, episode('2026-11-20T09:05', true)];

  it('follows new episodes in the range until the teacher edits it', async () => {
    const view = render(ReportScreen, { student: student() });
    await view.rerender({ student: student(later) });
    expect(through().value).toBe('2026-11-20');
    expect(count('Logged episodes')).toBe('4 Logged episodes');
  });

  it('keeps the teacher range fixed after an edit when new episodes arrive', async () => {
    const view = render(ReportScreen, { student: student() });
    await type(from(), '2026-11-17');
    await view.rerender({ student: student(later) });
    expect(from().value).toBe('2026-11-17');
    expect(through().value).toBe('2026-11-18');
  });

  it('follows the data again after Show all dates', async () => {
    const view = render(ReportScreen, { student: student() });
    await type(from(), '2026-11-17');
    await fireEvent.click(screen.getByRole('button', { name: 'Show all dates' }));
    await view.rerender({ student: student(later) });
    expect(through().value).toBe('2026-11-20');
  });
});

describe('ReportScreen paper controls', () => {
  it('shows Print report and an unchecked entries checkbox that is unchecked again on each mount', async () => {
    const view = render(ReportScreen, { student: student() });
    expect(printButton()).toBeEnabled();
    expect(entriesBox().checked).toBe(false);
    await fireEvent.click(entriesBox());
    expect(entriesBox().checked).toBe(true);
    view.unmount();
    render(ReportScreen, { student: student() });
    expect(entriesBox().checked).toBe(false);
  });

  it('shows no paper controls for a student with no episodes', () => {
    render(ReportScreen, { student: student([]) });
    expect(screen.queryByRole('button', { name: 'Print report' })).toBeNull();
    expect(
      screen.queryByRole('checkbox', { name: 'Include individual entries in print' }),
    ).toBeNull();
  });

  it('disables Print report while the range has no entries and enables it after Show all dates', async () => {
    render(ReportScreen, { student: student() });
    await type(from(), '2026-12-01');
    expect(printButton()).toBeDisabled();
    expect(entriesBox()).toBeEnabled();
    await fireEvent.click(screen.getByRole('button', { name: 'Show all dates' }));
    expect(printButton()).toBeEnabled();
  });

  it('disables Print report when From is after Through', async () => {
    render(ReportScreen, { student: student() });
    await type(from(), '2026-11-18');
    await type(through(), '2026-11-16');
    expect(printButton()).toBeDisabled();
  });

  it('keeps the print help line outside the print root and after the screen status line', () => {
    render(ReportScreen, { student: student() });
    const [screenLine, helpLine] = screen.getAllByRole('status');
    expect(
      screenLine.compareDocumentPosition(helpLine) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(printRoot().contains(helpLine)).toBe(false);
    expect(printRoot().contains(screenLine)).toBe(false);
  });
});

describe('ReportScreen print root', () => {
  it('marks the report area as the paper root with the print-only title first', () => {
    render(ReportScreen, { student: student() });
    const root = printRoot();
    expect(root).toHaveAttribute('data-report-paper');
    const title = root.firstElementChild!;
    expect(title.tagName).toBe('H1');
    expect(title).toHaveTextContent('Safe Hands Log · Student report');
    expect(title).toHaveAttribute('data-print-title');
    expect(title).toHaveAttribute('data-paper-only');
  });

  it('holds the summary and every teacher-only block, and keeps controls outside it', () => {
    render(ReportScreen, { student: student() });
    const root = printRoot();
    expect(root).toContainElement(screen.getByRole('heading', { name: 'Student A · Summary' }));
    const teacherOnly = document.querySelectorAll('[data-teacher-only]');
    expect(teacherOnly.length).toBeGreaterThan(0);
    teacherOnly.forEach((el) => expect(root).toContainElement(el as HTMLElement));
    [first(), last(), from(), through(), printButton(), entriesBox()].forEach((el) =>
      expect(root.contains(el)).toBe(false),
    );
    screen.getAllByRole('status').forEach((el) => expect(root.contains(el)).toBe(false));
  });

  it('keeps both disclosures inside screen-only wrappers within the root', () => {
    render(ReportScreen, { student: student() });
    const details = Array.from(printRoot().querySelectorAll('details'));
    expect(details).toHaveLength(2);
    details.forEach((d) => expect(d.closest('[data-screen-only]')).not.toBeNull());
  });
});

describe('ReportScreen print appendix', () => {
  const appendixHeadingEl = () =>
    screen.queryByRole('heading', { level: 2, name: /^Episode details/ });

  it('prints no appendix until the entries checkbox is checked', () => {
    render(ReportScreen, { student: student() });
    expect(appendixHeadingEl()).toBeNull();
  });

  it('adds a paper-only appendix after the charts with one row per in-range episode, leaving the on-screen entries closed', async () => {
    render(ReportScreen, { student: student() });
    await fireEvent.click(entriesBox());
    const heading = screen.getByRole('heading', { level: 2, name: 'Episode details · Student A' });
    expect(printRoot()).toContainElement(heading);
    const beforeChart = screen.getByRole('heading', { name: 'What happened just before' });
    expect(
      beforeChart.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    const section = heading.closest('section')!;
    expect(section).toHaveAttribute('data-paper-only');
    expect(section.querySelectorAll('tbody tr')).toHaveLength(3);
    const entries = Array.from(document.querySelectorAll('details')).find((d) =>
      d.querySelector('summary')?.textContent?.includes('Individual entries'),
    )!;
    expect(entries.open).toBe(false);
  });

  it('names the appendix with the full typed name, or the last name alone', async () => {
    render(ReportScreen, { student: student() });
    await fireEvent.click(entriesBox());
    await type(first(), 'Pat');
    await type(last(), 'Lee');
    expect(appendixHeadingEl()).toHaveTextContent('Episode details · Pat Lee');
    await type(first(), '');
    expect(appendixHeadingEl()).toHaveTextContent('Episode details · Lee');
  });

  it('lists only the entries in the chosen range', async () => {
    render(ReportScreen, { student: student() });
    await fireEvent.click(entriesBox());
    await type(from(), '2026-11-17');
    expect(appendixHeadingEl()!.closest('section')!.querySelectorAll('tbody tr')).toHaveLength(2);
  });
});

describe('ReportScreen teacher comments', () => {
  const commentsBox = () =>
    screen.getByRole('checkbox', { name: 'Include teacher comments' }) as HTMLInputElement;
  const commentsHeading = () =>
    screen.queryByRole('heading', { level: 2, name: 'Teacher comments' });
  const field = () =>
    screen.getByRole('textbox', { name: 'Teacher comments' }) as HTMLTextAreaElement;
  const follows = (a: Node, b: Node) =>
    Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts unchecked with no comments section, and resets the option and the text on each mount', async () => {
    const view = render(ReportScreen, { student: student() });
    expect(commentsBox().checked).toBe(false);
    expect(commentsHeading()).toBeNull();
    await fireEvent.click(commentsBox());
    await type(field(), 'Remember this');
    view.unmount();
    render(ReportScreen, { student: student() });
    expect(commentsBox().checked).toBe(false);
    expect(commentsHeading()).toBeNull();
    await fireEvent.click(commentsBox());
    expect(field().value).toBe('');
  });

  it('shows three blank write-on lines in the print root after the charts and before the first screen-only block', async () => {
    render(ReportScreen, { student: student() });
    await fireEvent.click(commentsBox());
    const heading = commentsHeading()!;
    expect(printRoot()).toContainElement(heading);
    expect(
      follows(screen.getByRole('heading', { name: 'What happened just before' }), heading),
    ).toBe(true);
    expect(follows(heading, printRoot().querySelector('[data-screen-only]')!)).toBe(true);
    expect(heading.closest('section')!.querySelectorAll('[data-comment-line]')).toHaveLength(3);
  });

  it('shows the typed comment with its line breaks in place of the lines as the teacher types', async () => {
    render(ReportScreen, { student: student() });
    await fireEvent.click(commentsBox());
    await type(field(), 'Great week\nUsed words at recess');
    const section = commentsHeading()!.closest('section')!;
    expect(section.querySelector('[data-comment-text]')!.textContent).toBe(
      'Great week\nUsed words at recess',
    );
    expect(section.querySelectorAll('[data-comment-line]')).toHaveLength(0);
  });

  it('puts the comments section before the entries appendix when both are included', async () => {
    render(ReportScreen, { student: student() });
    await fireEvent.click(commentsBox());
    await fireEvent.click(entriesBox());
    const appendix = screen.getByRole('heading', { level: 2, name: /^Episode details/ });
    expect(follows(commentsHeading()!, appendix)).toBe(true);
  });

  it('removes the section when the option is unchecked', async () => {
    render(ReportScreen, { student: student() });
    await fireEvent.click(commentsBox());
    expect(commentsHeading()).not.toBeNull();
    await fireEvent.click(commentsBox());
    expect(commentsHeading()).toBeNull();
  });

  it('never writes the comment to storage, the URL or the console', async () => {
    const secret = 'Private note 7Q';
    const hash = location.hash;
    const spies = [
      vi.spyOn(Storage.prototype, 'setItem'),
      vi.spyOn(history, 'pushState'),
      vi.spyOn(history, 'replaceState'),
      vi.spyOn(console, 'log').mockImplementation(() => {}),
      vi.spyOn(console, 'info').mockImplementation(() => {}),
      vi.spyOn(console, 'warn').mockImplementation(() => {}),
      vi.spyOn(console, 'error').mockImplementation(() => {}),
      vi.spyOn(console, 'debug').mockImplementation(() => {}),
    ];
    render(ReportScreen, { student: student() });
    await fireEvent.click(commentsBox());
    await type(field(), secret);
    for (const spy of spies) {
      for (const call of spy.mock.calls) expect(JSON.stringify(call)).not.toContain(secret);
    }
    expect(location.hash).toBe(hash);
  });
});

describe('ReportScreen save printable copy', () => {
  it('saves the print root under the student label and shows the filename in the help line', async () => {
    vi.mocked(downloadPrintableCopy).mockClear();
    render(ReportScreen, { student: { ...student(), label: 'Sam' } });
    await type(first(), 'Pat');
    await type(last(), 'Lee');
    await fireEvent.click(saveButton());
    expect(downloadPrintableCopy).toHaveBeenCalledTimes(1);
    expect(downloadPrintableCopy).toHaveBeenCalledWith(printRoot(), 'Sam');
    expect(screen.getAllByRole('status')[1].textContent).toBe(
      'Look in Downloads for Saved-File.html. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac.',
    );
  });

  it('disables Save printable copy while the range has no entries and enables it after Show all dates', async () => {
    render(ReportScreen, { student: student() });
    await type(from(), '2026-12-01');
    expect(saveButton()).toBeDisabled();
    await fireEvent.click(screen.getByRole('button', { name: 'Show all dates' }));
    expect(saveButton()).toBeEnabled();
  });

  it('shows no Save printable copy button for a student with no episodes', () => {
    render(ReportScreen, { student: student([]) });
    expect(screen.queryByRole('button', { name: 'Save printable copy' })).toBeNull();
  });
});
