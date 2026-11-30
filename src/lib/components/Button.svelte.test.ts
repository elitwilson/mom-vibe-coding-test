import { describe, it, expect, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Button from './Button.svelte';
import type { ButtonVariant } from './types';

const label = createRawSnippet(() => ({ render: () => '<span>Save</span>' }));

describe('Button', () => {
  it('renders a button of type button by default', () => {
    render(Button, { children: label });
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('type', 'button');
  });

  it('renders a link with the given href when href is passed', () => {
    render(Button, { children: label, href: '#/x' });
    expect(screen.getByRole('link', { name: 'Save' })).toHaveAttribute('href', '#/x');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('calls onclick when clicked', async () => {
    const onclick = vi.fn();
    render(Button, { children: label, onclick });
    await fireEvent.click(screen.getByRole('button'));
    expect(onclick).toHaveBeenCalledOnce();
  });

  it('spreads extra attributes onto the element', () => {
    render(Button, { children: label, 'data-initial-focus': '' });
    expect(screen.getByRole('button')).toHaveAttribute('data-initial-focus');
  });

  it.each<[ButtonVariant, string]>([
    ['primary', 'bg-primary'],
    ['secondary', 'bg-surface'],
    ['danger', 'bg-danger'],
  ])('the %s variant carries %s and the minimum touch target height', (variant, cls) => {
    render(Button, { children: label, variant });
    const classes = screen.getByRole('button').classList;
    expect(classes).toContain(cls);
    expect(classes).toContain('min-h-target');
  });

  it('the danger-secondary variant has a surface background, a danger border and a soft-danger hover', () => {
    render(Button, { children: label, variant: 'danger-secondary' });
    const classes = screen.getByRole('button').classList;
    expect(classes).toContain('bg-surface');
    expect(classes).toContain('text-danger');
    expect(classes).toContain('border-danger');
    expect(classes).toContain('hover:bg-danger-soft');
  });
});
