import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import ReportSummary from './ReportSummary.svelte';
import type { SummaryCount } from '../../domain/report-figures';

const counts: SummaryCount[] = [
  { label: 'Logged episodes', count: 8 },
  { label: 'Hit only', count: 2 },
  { label: 'Used a skill without hitting', count: 4 },
  { label: 'Hit and also tried a skill', count: 2 },
];

const props = {
  fullName: 'Pat Lee',
  range: { from: '2026-11-16', through: '2026-11-20' },
  finding: 'Most episodes happen at transitions.',
  counts,
  locale: 'en-US',
};

const PARAGRAPH =
  'This report summarizes the episodes entered in the Safe Hands Log during the dates shown. It shows when episodes were recorded, what the student was doing, and what happened just before. It also shows how the student responded in challenging situations, including times they used a skill instead of hitting and times they hit and also tried a skill. Seeing where the student is already using these skills helps everyone working with them build on that progress and reduce hitting.';

describe('ReportSummary', () => {
  it('headlines the section with the full name and a middle-dot separator, as a named region', () => {
    render(ReportSummary, props);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Pat Lee · Summary');
    expect(screen.getByRole('region', { name: 'Pat Lee · Summary' })).toBeInTheDocument();
  });

  it('shows the date range formatted in the given locale', () => {
    render(ReportSummary, props);
    expect(screen.getByText('Nov 16, 2026 through Nov 20, 2026')).toBeInTheDocument();
  });

  it('shows the fixed explanatory paragraph exactly', () => {
    render(ReportSummary, props);
    expect(screen.getByText(PARAGRAPH, { normalizer: (s) => s })).toBeInTheDocument();
  });

  it('puts the finding in exactly one teacher-only block and nothing else in one', () => {
    const { container } = render(ReportSummary, props);
    const blocks = container.querySelectorAll('[data-teacher-only]');
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toHaveTextContent('Most episodes happen at transitions.');
    expect(blocks[0]).not.toContainElement(screen.getByText(PARAGRAPH));
    expect(blocks[0]).not.toContainElement(screen.getByRole('list'));
  });

  it('orders heading, date line, paragraph, teacher-only block, then counts', () => {
    const { container } = render(ReportSummary, props);
    const order = [
      screen.getByRole('heading', { level: 2 }),
      screen.getByText('Nov 16, 2026 through Nov 20, 2026'),
      screen.getByText(PARAGRAPH),
      container.querySelector('[data-teacher-only]')!,
      screen.getByRole('list'),
    ];
    for (let i = 0; i < order.length - 1; i++) {
      expect(
        order[i].compareDocumentPosition(order[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it('lists each count above its label in the given order, zero as "0"', () => {
    render(ReportSummary, {
      ...props,
      counts: counts.map((c, i) => (i === 1 ? { ...c, count: 0 } : c)),
    });
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((i) => i.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      '8 Logged episodes',
      '0 Hit only',
      '4 Used a skill without hitting',
      '2 Hit and also tried a skill',
    ]);
  });

  it('lays the counts two across below the sm breakpoint and four across from it', () => {
    render(ReportSummary, props);
    const list = screen.getByRole('list');
    expect(list).toHaveClass('grid-cols-2');
    expect(list).toHaveClass('sm:grid-cols-4');
  });
});
