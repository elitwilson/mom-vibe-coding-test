import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRawSnippet, tick } from 'svelte';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Dialog from './Dialog.svelte';

const body = createRawSnippet(() => ({
  render: () => '<div><button>First</button><input aria-label="Name" /><button>Last</button></div>',
}));
const bodyWithSafeButton = createRawSnippet(() => ({
  render: () => '<div><button>Delete</button><button data-initial-focus>Cancel</button></div>',
}));

let opener: HTMLButtonElement;

beforeEach(() => {
  opener = document.createElement('button');
  opener.textContent = 'Open';
  document.body.appendChild(opener);
});

async function openDialog(props: Record<string, unknown> = {}) {
  const onclose = vi.fn();
  const view = render(Dialog, { open: false, title: 'Confirm', children: body, onclose, ...props });
  opener.focus();
  await view.rerender({ open: true });
  await tick();
  return { ...view, onclose };
}

describe('Dialog', () => {
  it('is named by its title', async () => {
    await openDialog();
    expect(screen.getByRole('dialog', { name: 'Confirm' })).toBeInTheDocument();
  });

  it('moves focus to the first focusable element when opened', async () => {
    await openDialog();
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
  });

  it('moves focus to the data-initial-focus element when there is one', async () => {
    await openDialog({ children: bodyWithSafeButton });
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
  });

  it('wraps Tab from the last focusable element to the first', async () => {
    await openDialog();
    const last = screen.getByRole('button', { name: 'Last' });
    last.focus();
    await fireEvent.keyDown(last, { key: 'Tab' });
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
  });

  it('wraps Shift+Tab from the first focusable element to the last', async () => {
    await openDialog();
    const first = screen.getByRole('button', { name: 'First' });
    first.focus();
    await fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
  });

  it('closes on Escape, calling onclose once and returning focus to the opener', async () => {
    const { onclose } = await openDialog();
    await fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.getByRole('dialog', { hidden: true })).not.toHaveAttribute('open');
    expect(onclose).toHaveBeenCalledOnce();
    expect(opener).toHaveFocus();
  });

  it('closes from the close button when closeLabel is given and returns focus to the opener', async () => {
    const { onclose } = await openDialog({ closeLabel: 'Close dialog' });
    await fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(screen.getByRole('dialog', { hidden: true })).not.toHaveAttribute('open');
    expect(onclose).toHaveBeenCalledOnce();
    expect(opener).toHaveFocus();
  });

  it('shows no close button without closeLabel', async () => {
    await openDialog();
    expect(screen.queryByRole('button', { name: /close/i })).toBeNull();
  });

  it('closes and returns focus to the opener when the parent sets open to false', async () => {
    const { onclose, rerender } = await openDialog();
    await rerender({ open: false });
    await tick();
    expect(screen.getByRole('dialog', { hidden: true })).not.toHaveAttribute('open');
    expect(onclose).toHaveBeenCalledOnce();
    expect(opener).toHaveFocus();
  });

  it('skips restoring focus when the opener has left the document', async () => {
    const { onclose } = await openDialog();
    const restore = vi.spyOn(opener, 'focus');
    opener.remove();
    await fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onclose).toHaveBeenCalledOnce();
    expect(restore).not.toHaveBeenCalled();
  });
});
