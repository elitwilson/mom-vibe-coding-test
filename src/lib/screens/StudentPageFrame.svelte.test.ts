import { describe, it, expect } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render, screen, within } from '@testing-library/svelte';
import StudentPageFrame from './StudentPageFrame.svelte';
import type { Student } from '../domain/model';

const student: Student = {
  id: 's1',
  label: 'Sam',
  skills: ['Use words'],
  episodeDescription: 'd',
  episodes: [],
};
const snippet = (text: string) => createRawSnippet(() => ({ render: () => `<p>${text}</p>` }));

describe('StudentPageFrame', () => {
  it('shows the label as the h1 and a back link to the students list', () => {
    render(StudentPageFrame, { student });
    expect(screen.getByRole('heading', { level: 1, name: 'Sam' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to students' })).toHaveAttribute('href', '#/');
  });

  it('renders only the header when no area is filled', () => {
    const { container } = render(StudentPageFrame, { student });
    expect(container.querySelectorAll('h2, section, ul, p')).toHaveLength(0);
    expect(screen.queryByRole('region')).toBeNull();
    expect(container.querySelector('header')?.parentElement?.children).toHaveLength(1);
  });

  it.each(['primaryAction', 'links', 'management', 'children'] as const)(
    'renders the %s content when supplied',
    (area) => {
      render(StudentPageFrame, { student, [area]: snippet(`content for ${area}`) });
      expect(screen.getByText(`content for ${area}`)).toBeInTheDocument();
    },
  );

  it('keeps each filled area separate from the others', () => {
    render(StudentPageFrame, {
      student,
      primaryAction: snippet('A'),
      links: snippet('B'),
      management: snippet('C'),
      children: snippet('D'),
    });
    const areas = ['A', 'B', 'C', 'D'].map((t) => screen.getByText(t).parentElement);
    expect(new Set(areas).size).toBe(4);
    expect(within(areas[0]!).queryByText('B')).toBeNull();
  });
});
