import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import ReportChart from './ReportChart.svelte';
import type { ChartKind } from '../../domain/report-figures';

const text = { caption: 'CAPTION', purpose: 'PURPOSE', guidance: null as string | null };
const buckets = [
  { label: 'Monday', count: 3 },
  { label: 'Tuesday', count: 0 },
];

describe('ReportChart', () => {
  it.each<[ChartKind, string]>([
    ['day', 'Day of the week'],
    ['time', 'Time of day'],
    ['setting', 'Setting or activity'],
    ['before', 'What happened just before'],
  ])('titles the %s chart "%s" on its heading, region and chart list', (kind, title) => {
    render(ReportChart, { kind, buckets, text });
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(title);
    expect(screen.getByRole('region', { name: title })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: title })).toBeInTheDocument();
  });

  it('shows the buckets as chart rows in the given order with their counts', () => {
    render(ReportChart, { kind: 'day', buckets, text });
    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Monday');
    expect(rows[0]).toHaveTextContent('3');
    expect(rows[1]).toHaveTextContent('Tuesday');
    expect(rows[1]).toHaveTextContent('0');
  });

  it('emphasises the caption and puts it before the purpose', () => {
    render(ReportChart, { kind: 'day', buckets, text });
    const caption = screen.getByText('CAPTION');
    expect(caption).toHaveClass('font-semibold');
    expect(
      caption.compareDocumentPosition(screen.getByText('PURPOSE')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows guidance after the purpose when present', () => {
    render(ReportChart, { kind: 'day', buckets, text: { ...text, guidance: 'G' } });
    expect(
      screen.getByText('PURPOSE').compareDocumentPosition(screen.getByText('G')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows only the caption and purpose paragraphs when guidance is null', () => {
    const { container } = render(ReportChart, { kind: 'day', buckets, text });
    expect(container.querySelectorAll('section p')).toHaveLength(2);
  });

  it('renders an all-zero chart without throwing', () => {
    expect(() =>
      render(ReportChart, {
        kind: 'day',
        buckets: [
          { label: 'Monday', count: 0 },
          { label: 'Tuesday', count: 0 },
        ],
        text,
      }),
    ).not.toThrow();
  });
});
