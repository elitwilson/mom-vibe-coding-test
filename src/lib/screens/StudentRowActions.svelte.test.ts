import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import StudentRowActions from './StudentRowActions.svelte';
import type { Student } from '../domain/model';

const student: Student = {
  id: 's1',
  label: 'Sam',
  skills: ['Use words'],
  episodeDescription: 'd',
  episodes: [],
};

describe('StudentRowActions', () => {
  it('shows a More button with visible text, named for the student, when there are menu items', () => {
    render(StudentRowActions, { student, menuItems: [{ label: 'Delete', onselect: () => {} }] });
    const trigger = screen.getByRole('button', { name: 'More actions for Sam' });
    expect(trigger).toHaveTextContent('More');
  });

  it('calls onselect when a menu item is chosen', async () => {
    const onselect = vi.fn();
    render(StudentRowActions, { student, menuItems: [{ label: 'Delete', onselect }] });
    await fireEvent.click(screen.getByRole('button', { name: 'More actions for Sam' }));
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(onselect).toHaveBeenCalledOnce();
  });

  it('renders no More button when there are no menu items', () => {
    render(StudentRowActions, { student, menuItems: [] });
    expect(screen.queryByRole('button')).toBeNull();
  });
});
