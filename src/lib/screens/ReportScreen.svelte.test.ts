import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import ReportScreen from './ReportScreen.svelte';
import type { Episode, Student } from '../domain/model';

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
    expect(screen.getByRole('status')).toHaveTextContent('Showing a pretend log.');
  });

  it('keeps an empty status line when no status is given', () => {
    render(ReportScreen, { student: student() });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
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

  it('uses the label everywhere when both names are empty', () => {
    render(ReportScreen, { student: student() });
    expect(h2Names()).toContain('Student A · Summary');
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
