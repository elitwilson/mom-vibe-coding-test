import { describe, it, expect, vi } from 'vitest';
import { tick } from 'svelte';
import { render, screen, fireEvent, within } from '@testing-library/svelte';
import SkillDialog from './SkillDialog.svelte';

const choices = ['Use words', 'Ask for a break'];

async function show(selected = '') {
  const onchoose = vi.fn();
  const view = render(SkillDialog, { open: false, choices, selected, onchoose });
  await view.rerender({ open: true });
  await tick();
  return { ...view, onchoose };
}

const dialog = () => screen.getByRole('dialog', { name: 'Which skill did the student use?' });

describe('SkillDialog', () => {
  it('lists each skill and Cancel, with no Clear skill while none is chosen', async () => {
    await show();
    const names = within(dialog())
      .getAllByRole('button')
      .map((b) => b.textContent?.trim());
    expect(names).toEqual(['Use words', 'Ask for a break', 'Cancel']);
    expect(within(dialog()).getAllByRole('button', { name: 'Use words' })[0]).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('marks the chosen skill pressed and offers Clear skill', async () => {
    await show('Use words');
    expect(within(dialog()).getByRole('button', { name: 'Use words' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(dialog()).getByRole('button', { name: 'Ask for a break' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(within(dialog()).getByRole('button', { name: 'Clear skill' })).toBeInTheDocument();
  });

  it('reports the chosen skill and closes', async () => {
    const { onchoose } = await show();
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Ask for a break' }));
    expect(onchoose).toHaveBeenCalledWith('Ask for a break');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('reports an empty skill for Clear skill and closes', async () => {
    const { onchoose } = await show('Use words');
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Clear skill' }));
    expect(onchoose).toHaveBeenCalledWith('');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes on Cancel without reporting a choice', async () => {
    const { onchoose } = await show('Use words');
    await fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }));
    expect(onchoose).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
