import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import ReportChartNote from './ReportChartNote.svelte';

describe('ReportChartNote', () => {
  it('explains what a zero means and what the log reflects', () => {
    render(ReportChartNote);
    expect(
      screen.getByText(
        'A zero means no episodes were logged for that category. The log reflects what people noticed and recorded.',
      ),
    ).toBeInTheDocument();
  });
});
