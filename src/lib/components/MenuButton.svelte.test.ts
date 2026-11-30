import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import MenuButton from './MenuButton.svelte';

function setup() {
  const onselect = [vi.fn(), vi.fn(), vi.fn()];
  const items = [
    { label: 'Edit', onselect: onselect[0] },
    { label: 'Export', onselect: onselect[1] },
    { label: 'Delete', onselect: onselect[2], tone: 'danger' as const },
  ];
  render(MenuButton, { label: 'More actions for Sam', items });
  const trigger = screen.getByRole('button', { name: 'More actions for Sam' });
  return { trigger, onselect };
}

const focusedLabel = () => document.activeElement?.textContent;

describe('MenuButton trigger', () => {
  it('declares a menu popup and starts collapsed', () => {
    const { trigger } = setup();
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('shows the visible text beside solid dots while keeping the full accessible name', () => {
    render(MenuButton, { label: 'More actions for Sam', text: 'More', items: [] });
    const trigger = screen.getByRole('button', { name: 'More actions for Sam' });
    expect(trigger).toHaveAttribute('aria-label', 'More actions for Sam');
    expect(trigger).not.toHaveAttribute('title');
    expect(trigger).toHaveTextContent('More');
    expect(trigger.querySelectorAll('svg circle')).toHaveLength(3);
    expect(trigger.classList).toContain('border');
  });

  it('opens on click and names the menu by the trigger', async () => {
    const { trigger } = setup();
    await fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu', { name: 'More actions for Sam' })).toBeInTheDocument();
    expect(screen.getAllByRole('menuitem')).toHaveLength(3);
  });

  it.each(['Enter', ' ', 'ArrowDown'])('opens with %j and focuses the first item', async (key) => {
    const { trigger } = setup();
    await fireEvent.keyDown(trigger, { key });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(focusedLabel()).toBe('Edit');
  });

  it('opens with ArrowUp and focuses the last item', async () => {
    const { trigger } = setup();
    await fireEvent.keyDown(trigger, { key: 'ArrowUp' });
    expect(focusedLabel()).toBe('Delete');
  });
});

describe('MenuButton open menu', () => {
  async function open() {
    const ctx = setup();
    await fireEvent.keyDown(ctx.trigger, { key: 'ArrowDown' });
    return ctx;
  }

  it('moves focus down and wraps from the last item to the first', async () => {
    await open();
    await fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(focusedLabel()).toBe('Export');
    await fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    await fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(focusedLabel()).toBe('Edit');
  });

  it('moves focus up and wraps from the first item to the last', async () => {
    await open();
    await fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(focusedLabel()).toBe('Delete');
    await fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(focusedLabel()).toBe('Export');
  });

  it('jumps to the last item with End and the first with Home', async () => {
    await open();
    await fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(focusedLabel()).toBe('Delete');
    await fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(focusedLabel()).toBe('Edit');
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    const { trigger } = await open();
    await fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('closes on Tab without trapping focus', async () => {
    const { trigger } = await open();
    await fireEvent.keyDown(document.activeElement!, { key: 'Tab' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('runs the chosen item once after closing, with focus already back on the trigger', async () => {
    const { trigger, onselect } = await open();
    let focusDuringSelect: Element | null = null;
    onselect[1].mockImplementation(() => {
      focusDuringSelect = document.activeElement;
    });
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Export' }));
    expect(onselect[1]).toHaveBeenCalledOnce();
    expect(onselect[0]).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveFocus();
    expect(focusDuringSelect).toBe(trigger);
  });

  it('chooses the focused item with Enter', async () => {
    const { trigger, onselect } = await open();
    await fireEvent.keyDown(document.activeElement!, { key: 'Enter' });
    expect(onselect[0]).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('closes when the teacher clicks outside the menu', async () => {
    await open();
    await fireEvent.click(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('styles danger items in the danger colour', async () => {
    await open();
    expect(screen.getByRole('menuitem', { name: 'Delete' }).classList).toContain('text-danger');
  });
});
