import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import ReportSettingJustBefore from './ReportSettingJustBefore.svelte';

const rows = [
  {
    setting: 'Classroom',
    justBefore: 'Asked to stop',
    hitOnly: 1,
    skillOnly: 0,
    both: 2,
    total: 3,
  },
  { setting: 'Recess', justBefore: 'Peer took item', hitOnly: 0, skillOnly: 4, both: 0, total: 4 },
];

describe('ReportSettingJustBefore', () => {
  it('is a closed details element titled by its summary', () => {
    const { container } = render(ReportSettingJustBefore, { rows });
    const details = container.querySelector('details')!;
    expect(details).not.toHaveAttribute('open');
    expect(details.querySelector('summary')).toHaveTextContent(
      'Setting and what happened just before',
    );
  });

  it('has the six column headers', () => {
    render(ReportSettingJustBefore, { rows });
    expect(screen.getAllByRole('columnheader', { hidden: true }).map((h) => h.textContent)).toEqual(
      ['Setting', 'What happened just before', 'Hit only', 'Skill only', 'Both', 'Total'],
    );
  });

  it('renders one body row per input row with cells in column order', () => {
    render(ReportSettingJustBefore, { rows });
    const body = screen.getAllByRole('row', { hidden: true }).slice(1);
    expect(
      body.map((r) =>
        within(r)
          .getAllByRole('cell', { hidden: true })
          .map((c) => c.textContent),
      ),
    ).toEqual([
      ['Classroom', 'Asked to stop', '1', '0', '2', '3'],
      ['Recess', 'Peer took item', '0', '4', '0', '4'],
    ]);
  });
});
