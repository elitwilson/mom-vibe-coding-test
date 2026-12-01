import { describe, it, expect } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render } from '@testing-library/svelte';
import TeacherOnly from './TeacherOnly.svelte';

const children = createRawSnippet(() => ({ render: () => '<span>X</span>' }));

describe('TeacherOnly', () => {
  it('marks its root with data-teacher-only and shows the label before the content', () => {
    const { container } = render(TeacherOnly, { children });
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveAttribute('data-teacher-only');
    expect(root.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'Only you see this. It is not part of the report families receive. X',
    );
  });
});
