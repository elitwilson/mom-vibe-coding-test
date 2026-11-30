import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import IconButton from './IconButton.svelte';

describe('IconButton', () => {
  it('is named by its label', () => {
    render(IconButton, { label: 'Delete Sam', icon: 'trash' });
    const button = screen.getByRole('button', { name: 'Delete Sam' });
    expect(button).toHaveAttribute('title', 'Delete Sam');
  });

  it('is at least 44 by 44 pixels', () => {
    render(IconButton, { label: 'Edit', icon: 'edit' });
    expect(screen.getByRole('button').classList).toContain('size-target');
  });

  it('hides its svg from assistive technology', () => {
    render(IconButton, { label: 'Edit', icon: 'edit' });
    expect(screen.getByRole('button').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('calls onclick when clicked', async () => {
    const onclick = vi.fn();
    render(IconButton, { label: 'Edit', icon: 'edit', onclick });
    await fireEvent.click(screen.getByRole('button'));
    expect(onclick).toHaveBeenCalledOnce();
  });
});
