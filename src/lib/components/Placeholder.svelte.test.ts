import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Placeholder from './Placeholder.svelte';

describe('Placeholder', () => {
  it('shows the app name as a visible heading', () => {
    render(Placeholder);
    expect(screen.getByRole('heading', { name: 'Safe Hands Log' })).toBeVisible();
  });
});
