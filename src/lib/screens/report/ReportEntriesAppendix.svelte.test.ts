import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import ReportEntriesAppendix from './ReportEntriesAppendix.svelte';
import { entryTableRows } from './ReportEntries.svelte';
import { ENTRIES_HEADERS, appendixHeading } from './report-text';
import type { EntryRow } from '../../domain/report-figures';

const rows = [
  ['Nov 16, 2026', 'Monday', '9:05 AM', 'Classroom', 'Asked to stop', 'Hit', ''],
  [
    'Nov 17, 2026',
    'Tuesday',
    '1:15 PM',
    'Recess',
    'Peer took item',
    'Used a skill',
    'Ask for a break',
  ],
  [
    'Nov 18, 2026',
    'Wednesday',
    '10:00 AM',
    'Hallway',
    'Waiting',
    'Hit and used a skill',
    'Walk away',
  ],
].map(
  ([date, weekday, time, setting, justBefore, outcome, skill]) =>
    ({ date, weekday, time, setting, justBefore, outcome, skill }) as unknown as EntryRow,
);

describe('ReportEntriesAppendix', () => {
  it('is a paper-only section headed with the student name', () => {
    const { container } = render(ReportEntriesAppendix, { name: 'Pat Lee', rows });
    expect(
      screen.getByRole('heading', { level: 2, name: 'Episode details · Pat Lee' }),
    ).toBeInTheDocument();
    const section = container.querySelector('section')!;
    expect(section).toHaveAttribute('data-paper-only');
    expect(section).toHaveAttribute('data-report-appendix');
    expect(section).toHaveAccessibleName('Episode details · Pat Lee');
  });

  it('lists every entry with the same headers and cells as the on-screen table', () => {
    render(ReportEntriesAppendix, { name: 'Pat Lee', rows });
    expect(screen.getAllByRole('columnheader', { hidden: true }).map((h) => h.textContent)).toEqual(
      [...ENTRIES_HEADERS],
    );
    const body = screen.getAllByRole('row', { hidden: true }).slice(1);
    const cells = body.map((r) =>
      within(r)
        .getAllByRole('cell', { hidden: true })
        .map((c) => c.textContent),
    );
    expect(body).toHaveLength(3);
    expect(cells).toEqual(entryTableRows(rows));
  });
});

describe('appendixHeading', () => {
  it('joins the title and name with a middle dot', () => {
    expect(appendixHeading('Pat Lee')).toBe('Episode details · Pat Lee');
  });
});

describe('entryTableRows', () => {
  it('maps each entry to date, weekday, time, setting, just-before, outcome, skill', () => {
    expect(entryTableRows(rows.slice(0, 1))).toEqual([
      ['Nov 16, 2026', 'Monday', '9:05 AM', 'Classroom', 'Asked to stop', 'Hit', ''],
    ]);
  });
});
