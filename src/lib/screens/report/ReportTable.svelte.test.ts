import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import ReportTable from './ReportTable.svelte';

const props = {
  caption: 'Totals',
  headers: ['Name', 'Count'],
  rows: [
    ['Ann', 0],
    ['Bo', 12],
  ],
};

describe('ReportTable', () => {
  it('names the table with its caption', () => {
    render(ReportTable, props);
    expect(screen.getByRole('table', { name: 'Totals' })).toBeInTheDocument();
  });

  it('wraps the table in a keyboard-focusable scrolling region named by the caption', () => {
    render(ReportTable, props);
    const region = screen.getByRole('region', { name: 'Totals' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region).toHaveClass('overflow-x-auto');
    expect(within(region).getByRole('table')).toBeInTheDocument();
  });

  it('renders column headers with col scope', () => {
    render(ReportTable, props);
    const headers = screen.getAllByRole('columnheader');
    expect(headers.map((h) => h.textContent)).toEqual(['Name', 'Count']);
    headers.forEach((h) => expect(h).toHaveAttribute('scope', 'col'));
  });

  it('renders one body row per input row with cells in order, and zero as "0"', () => {
    render(ReportTable, props);
    const rows = screen.getAllByRole('row').slice(1);
    expect(
      rows.map((r) =>
        within(r)
          .getAllByRole('cell')
          .map((c) => c.textContent),
      ),
    ).toEqual([
      ['Ann', '0'],
      ['Bo', '12'],
    ]);
  });
});
