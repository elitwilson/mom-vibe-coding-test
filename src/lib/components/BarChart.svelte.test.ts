import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import BarChart from './BarChart.svelte';
import type { BarChartItem } from './types';

const week: BarChartItem[] = [
  { label: 'Monday', count: 3 },
  { label: 'Tuesday', count: 0 },
  { label: 'Wednesday', count: 6 },
];

describe('BarChart', () => {
  it('names the list with the label it is given', () => {
    render(BarChart, { label: 'Day of week', items: week });
    expect(screen.getByRole('list', { name: 'Day of week' })).toBeInTheDocument();
  });

  it('shows one row per item in the given order with its label and count as text', () => {
    render(BarChart, { label: 'Day of week', items: week });
    const rows = within(screen.getByRole('list', { name: 'Day of week' })).getAllByRole('listitem');
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent(/Monday\s*3/);
    expect(rows[1]).toHaveTextContent(/Tuesday\s*0/);
    expect(rows[2]).toHaveTextContent(/Wednesday\s*6/);
  });

  it('scales each bar to the largest count in the chart', () => {
    render(BarChart, { label: 'Day of week', items: week });
    const rows = screen.getAllByRole('listitem');
    expect(rows[2].querySelector('[data-chart-bar]')).toHaveAttribute('width', '100');
    expect(rows[0].querySelector('[data-chart-bar]')).toHaveAttribute('width', '50');
  });

  it('omits the bar for a zero count but keeps its row and empty track', () => {
    render(BarChart, { label: 'Day of week', items: week });
    const row = screen.getAllByRole('listitem')[1];
    expect(row.querySelector('[data-chart-bar]')).toBeNull();
    expect(row.querySelectorAll('svg rect')).toHaveLength(1);
  });

  it('renders every row with no bar when all counts are zero', () => {
    const items = [
      { label: 'A', count: 0 },
      { label: 'B', count: 0 },
    ];
    const { container } = render(BarChart, { label: 'Zeros', items });
    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent(/A\s*0/);
    expect(rows[1]).toHaveTextContent(/B\s*0/);
    expect(container.querySelector('[data-chart-bar]')).toBeNull();
  });

  it('renders an empty list for no items', () => {
    render(BarChart, { label: 'Empty', items: [] });
    expect(screen.getByRole('list', { name: 'Empty' })).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('hides every bar graphic from assistive technology', () => {
    const { container } = render(BarChart, { label: 'Day of week', items: week });
    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(3);
    svgs.forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'));
  });

  it('lets a long label wrap in its own column while bar and count keep their size', () => {
    const label = 'Adult gave a direction or correction';
    const { container } = render(BarChart, { label: 'Just before', items: [{ label, count: 1 }] });
    const [labelEl, , countEl] = Array.from(screen.getByRole('listitem').children);
    expect(labelEl).toHaveTextContent(label);
    expect(labelEl).toHaveClass('min-w-0', 'flex-1');
    expect(labelEl.className).not.toMatch(/truncate|whitespace-nowrap/);
    expect(container.querySelector('svg')).toHaveClass('shrink-0');
    expect(countEl).toHaveClass('shrink-0');
  });

  it('marks each row track so print styles can outline it', () => {
    const { container } = render(BarChart, { label: 'Day of week', items: week });
    const tracks = container.querySelectorAll('[data-chart-track]');
    expect(tracks).toHaveLength(3);
    tracks.forEach((track) => expect(track.closest('svg')).not.toBeNull());
    expect(container.querySelector('[data-chart-bar]')).not.toHaveAttribute('data-chart-track');
  });

  it('colours the fill and track from theme tokens', () => {
    const { container } = render(BarChart, { label: 'Day of week', items: week });
    expect(container.querySelector('[data-chart-bar]')).toHaveClass('fill-primary');
    expect(container.querySelector('svg rect:not([data-chart-bar])')).toHaveClass('fill-border');
  });
});
