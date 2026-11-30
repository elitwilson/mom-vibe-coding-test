import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/svelte';
import RecordOutcome from './RecordOutcome.svelte';

function show(props: { hit?: boolean; skill?: string } = {}) {
  const onhit = vi.fn();
  const onskill = vi.fn();
  const view = render(RecordOutcome, {
    hit: props.hit ?? false,
    skill: props.skill ?? '',
    skillChoices: ['Use words', 'Ask for a break'],
    onhit,
    onskill,
  });
  return { ...view, onhit, onskill };
}

describe('RecordOutcome', () => {
  it('groups a Hit checkbox and a Used a skill button under the question', () => {
    show();
    const group = screen.getByRole('group', { name: 'What did the student do?' });
    expect(group).toHaveAttribute('tabindex', '-1');
    expect(within(group).getByRole('checkbox', { name: 'Hit' })).not.toBeChecked();
    const skill = within(group).getByRole('button', { name: 'Used a skill' });
    expect(skill).toHaveAttribute('aria-haspopup', 'dialog');
    expect(skill).toHaveAttribute('aria-pressed', 'false');
  });

  it('reports Hit turning on and off', async () => {
    const { onhit, rerender } = show();
    await fireEvent.click(screen.getByRole('checkbox', { name: 'Hit' }));
    expect(onhit).toHaveBeenLastCalledWith(true);
    await rerender({ hit: true });
    expect(screen.getByRole('checkbox', { name: 'Hit' })).toBeChecked();
    await fireEvent.click(screen.getByRole('checkbox', { name: 'Hit' }));
    expect(onhit).toHaveBeenLastCalledWith(false);
  });

  it('shows the chosen skill name on a pressed button', () => {
    show({ skill: 'Use words' });
    const button = screen.getByRole('button', { name: 'Use words' });
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: 'Used a skill' })).toBeNull();
  });

  it('opens the skill dialog and reports the skill picked there', async () => {
    const { onskill } = show();
    await fireEvent.click(screen.getByRole('button', { name: 'Used a skill' }));
    const dialog = screen.getByRole('dialog', { name: 'Which skill did the student use?' });
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Use words' }));
    expect(onskill).toHaveBeenCalledWith('Use words');
  });

  it('reports an empty skill when Clear skill is chosen', async () => {
    const { onskill } = show({ skill: 'Use words' });
    await fireEvent.click(screen.getByRole('button', { name: 'Use words' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Clear skill' }));
    expect(onskill).toHaveBeenCalledWith('');
  });

  it('returns focus to the Used a skill button when the dialog closes', async () => {
    show();
    const opener = screen.getByRole('button', { name: 'Used a skill' });
    opener.focus();
    await fireEvent.click(opener);
    await fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(opener).toHaveFocus();
  });
});
