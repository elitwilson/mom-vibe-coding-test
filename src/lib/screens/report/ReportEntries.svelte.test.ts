import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import ReportEntries from './ReportEntries.svelte';
import type { EntryRow } from '../../domain/report-figures';

const rows = [
  {
    date: 'Nov 16, 2026',
    weekday: 'Monday',
    time: '9:05 AM',
    setting: 'Classroom',
    justBefore: 'Asked to stop',
    outcome: 'Hit',
    skill: '',
  },
  {
    date: 'Nov 17, 2026',
    weekday: 'Tuesday',
    time: '1:15 PM',
    setting: 'Recess',
    justBefore: 'Peer took item',
    outcome: 'Used a skill',
    skill: 'Ask for a break',
  },
] as unknown as EntryRow[];

describe('ReportEntries', () => {
  it('is a closed details element titled by its summary', () => {
    const { container } = render(ReportEntries, { rows });
    const details = container.querySelector('details')!;
    expect(details).not.toHaveAttribute('open');
    expect(details.querySelector('summary')).toHaveTextContent('Individual entries');
  });

  it('has the seven column headers', () => {
    render(ReportEntries, { rows });
    expect(screen.getAllByRole('columnheader', { hidden: true }).map((h) => h.textContent)).toEqual(
      [
        'Date',
        'Day',
        'Time',
        'Setting',
        'What happened just before',
        'Outcome',
        'Replacement skill',
      ],
    );
  });

  it('renders one row per entry in column order, with an empty skill cell when there is no skill', () => {
    render(ReportEntries, { rows });
    const body = screen.getAllByRole('row', { hidden: true }).slice(1);
    const cells = body.map((r) =>
      within(r)
        .getAllByRole('cell', { hidden: true })
        .map((c) => c.textContent),
    );
    expect(cells).toEqual([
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
    ]);
  });
});
