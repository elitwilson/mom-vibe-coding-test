import { describe, it, expect, vi } from 'vitest';
import { tick } from 'svelte';
import { render, screen, fireEvent } from '@testing-library/svelte';
import UnsavedEpisodeDialog from './UnsavedEpisodeDialog.svelte';

async function openDialog() {
  const onanswer = vi.fn();
  const view = render(UnsavedEpisodeDialog, { open: false, onanswer });
  await view.rerender({ open: true });
  await tick();
  return { ...view, onanswer };
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('UnsavedEpisodeDialog', () => {
  it('warns that leaving loses the episode and focuses Keep recording', async () => {
    await openDialog();
    expect(screen.getByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument();
    expect(
      screen.getByText("This episode hasn't been saved. If you leave now, it will be lost."),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep recording' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Discard episode' })).toBeInTheDocument();
  });

  it('answers stay when Keep recording is clicked', async () => {
    const { onanswer } = await openDialog();
    await click('Keep recording');
    expect(onanswer).toHaveBeenCalledExactlyOnceWith(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('answers leave when Discard episode is clicked', async () => {
    const { onanswer } = await openDialog();
    await click('Discard episode');
    expect(onanswer).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('answers stay when Escape is pressed', async () => {
    const { onanswer } = await openDialog();
    await fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onanswer).toHaveBeenCalledExactlyOnceWith(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('answers stay on a second opening after Discard was chosen on the first', async () => {
    const { onanswer, rerender } = await openDialog();
    await click('Discard episode');
    onanswer.mockClear();
    await rerender({ open: true });
    await tick();
    await click('Keep recording');
    expect(onanswer).toHaveBeenCalledExactlyOnceWith(false);
  });
});
