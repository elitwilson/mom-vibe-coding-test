import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import ReportNextWeek from './ReportNextWeek.svelte';

describe('ReportNextWeek', () => {
  it('puts the heading and suggestion inside the teacher-only root element', () => {
    const { container } = render(ReportNextWeek, { suggestion: 'Offer a break card.' });
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute('data-teacher-only');
    expect(root).toContainElement(
      screen.getByRole('heading', { level: 2, name: 'What to try next week' }),
    );
    expect(root).toContainElement(screen.getByText('Offer a break card.'));
  });

  it('leaves no text behind when the teacher-only element is removed', () => {
    const { container } = render(ReportNextWeek, { suggestion: 'Offer a break card.' });
    container.querySelector('[data-teacher-only]')!.remove();
    expect(container.textContent?.trim()).toBe('');
  });
});
