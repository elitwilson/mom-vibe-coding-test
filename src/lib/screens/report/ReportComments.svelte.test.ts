import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import ReportComments from './ReportComments.svelte';

function lines(container: HTMLElement) {
  return Array.from(container.querySelectorAll('[data-comment-line]'));
}

describe('ReportComments', () => {
  it('shows three hidden write-on lines under a Teacher comments heading when the comment is empty', () => {
    const { container } = render(ReportComments, { comments: '' });
    const section = screen.getByRole('region', { name: 'Teacher comments' });
    expect(section.querySelector('h2')).toHaveTextContent('Teacher comments');
    const found = lines(container);
    expect(found).toHaveLength(3);
    for (const line of found) expect(line).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('[data-comment-text]')).toBeNull();
  });

  it('treats a whitespace-only comment as blank', () => {
    const { container } = render(ReportComments, { comments: '   \n\t ' });
    expect(lines(container)).toHaveLength(3);
    expect(container.querySelector('[data-comment-text]')).toBeNull();
  });

  it('shows the trimmed comment with its internal line breaks and no write-on lines', () => {
    const { container } = render(ReportComments, { comments: '  First line\nSecond line  ' });
    expect(lines(container)).toHaveLength(0);
    const paragraphs = container.querySelectorAll('[data-comment-text]');
    expect(paragraphs).toHaveLength(1);
    expect(paragraphs[0].textContent).toBe('First line\nSecond line');
  });

  it('renders the comment as text, never as HTML', () => {
    const { container } = render(ReportComments, { comments: '<b>hi</b>' });
    const paragraph = container.querySelector('[data-comment-text]')!;
    expect(paragraph.textContent).toBe('<b>hi</b>');
    expect(paragraph.querySelector('b')).toBeNull();
  });

  it('previews on screen and in print, and keeps line breaks and wraps long words', () => {
    const { container } = render(ReportComments, { comments: 'Some words' });
    const section = container.querySelector('section')!;
    expect(section).toHaveAttribute('data-report-comments');
    expect(section).not.toHaveAttribute('data-paper-only');
    expect(section).not.toHaveAttribute('data-screen-only');
    expect(section).not.toHaveAttribute('data-teacher-only');
    const paragraph = container.querySelector('[data-comment-text]')!;
    expect(paragraph).toHaveClass('whitespace-pre-wrap');
    expect(paragraph).toHaveClass('wrap-anywhere');
  });
});
