import { describe, it, expect, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Banner from './Banner.svelte';

const children = createRawSnippet(() => ({ render: () => '<span>Saved</span>' }));

describe('Banner', () => {
  it('calls ondismiss once when the dismiss button is clicked', async () => {
    const ondismiss = vi.fn();
    render(Banner, { children, ondismiss, dismissLabel: 'Dismiss' });
    await fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(ondismiss).toHaveBeenCalledOnce();
  });

  it('renders no button without ondismiss', () => {
    render(Banner, { children });
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('announces the error tone as an alert', () => {
    render(Banner, { children, tone: 'error' });
    expect(screen.getByRole('alert')).toHaveTextContent('Saved');
  });

  it.each(['info', 'success'] as const)('announces the %s tone as a status', (tone) => {
    render(Banner, { children, tone });
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
  });

  it('defaults to the info tone', () => {
    render(Banner, { children });
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
