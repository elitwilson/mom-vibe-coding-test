import { describe, it, expect } from 'vitest';
import { createRawSnippet } from 'svelte';
import { render, screen } from '@testing-library/svelte';
import PageHeader from './PageHeader.svelte';

const actions = createRawSnippet(() => ({ render: () => '<button>Add student</button>' }));

describe('PageHeader', () => {
  it('shows the title as the level-1 heading', () => {
    render(PageHeader, { title: 'Students' });
    expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
  });

  it('renders a back link named by its label and pointing at its href', () => {
    render(PageHeader, { title: 'Sam', back: { href: '#/', label: 'All students' } });
    expect(screen.getByRole('link', { name: 'All students' })).toHaveAttribute('href', '#/');
  });

  it('renders no link without a back target', () => {
    render(PageHeader, { title: 'Students' });
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('renders the actions snippet', () => {
    render(PageHeader, { title: 'Students', actions });
    expect(screen.getByRole('button', { name: 'Add student' })).toBeInTheDocument();
  });
});
