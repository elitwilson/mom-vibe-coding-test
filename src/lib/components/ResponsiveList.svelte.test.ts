import { describe, it, expect } from 'vitest';
import { createRawSnippet, mount, unmount } from 'svelte';
import { render, screen, within } from '@testing-library/svelte';
import ResponsiveList from './ResponsiveList.svelte';
import Button from './Button.svelte';
import MenuButton from './MenuButton.svelte';
import { setViewportWide } from './testing/match-media';

interface Row {
  id: string;
  name: string;
  episodes: number;
}
const items: Row[] = [
  { id: 'a', name: 'Sam', episodes: 3 },
  { id: 'b', name: 'Riley', episodes: 5 },
];

const primary = createRawSnippet<[Row]>((row) => ({
  render: () => `<a href="#/${row().id}">${row().name}</a>`,
}));
const episodesCell = createRawSnippet<[Row]>((row) => ({
  render: () => `<span>${row().episodes} episodes</span>`,
}));
const actions = createRawSnippet<[Row]>(() => ({
  render: () => '<span data-testid="action">Open</span>',
}));

function props(extra: Record<string, unknown> = {}) {
  return {
    items,
    key: (r: Row) => r.id,
    caption: 'Students',
    primaryHeader: 'Student',
    primary,
    columns: [{ header: 'Episodes', cell: episodesCell }],
    actionsHeader: 'Actions',
    actions,
    ...extra,
  };
}

describe('ResponsiveList on a wide viewport', () => {
  it('renders a table named by the caption with headers in order', () => {
    setViewportWide(true);
    render(ResponsiveList<Row>, props());
    const table = screen.getByRole('table', { name: 'Students' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent?.trim()),
    ).toEqual(['Student', 'Episodes', 'Actions']);
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('renders one row per item with the primary snippet as the row header and the actions inside', () => {
    setViewportWide(true);
    render(ResponsiveList<Row>, props());
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByRole('rowheader')).toHaveTextContent('Sam');
    expect(within(rows[1]).getByRole('rowheader')).toHaveTextContent('Riley');
    expect(within(rows[0]).getByText('3 episodes')).toBeInTheDocument();
    expect(within(rows[0]).getByTestId('action')).toBeInTheDocument();
  });

  it('renders nothing when there are no items', () => {
    setViewportWide(true);
    render(ResponsiveList<Row>, props({ items: [] }));
    expect(screen.queryByRole('table')).toBeNull();
  });
});

describe('ResponsiveList on a narrow viewport', () => {
  it('renders a list named by the caption with one item per row and no table', () => {
    setViewportWide(false);
    render(ResponsiveList<Row>, props());
    expect(screen.queryByRole('table')).toBeNull();
    const list = screen.getByRole('list', { name: 'Students' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows the primary, each column header and cell, and the actions in every item', () => {
    setViewportWide(false);
    render(ResponsiveList<Row>, props());
    const first = screen.getAllByRole('listitem')[0];
    expect(within(first).getByRole('link', { name: 'Sam' })).toBeInTheDocument();
    expect(within(first).getByText('Episodes')).toBeInTheDocument();
    expect(within(first).getByText('3 episodes')).toBeInTheDocument();
    expect(within(first).getByTestId('action')).toBeInTheDocument();
  });

  it('has room in the action area for two buttons and a More menu', () => {
    setViewportWide(false);
    const rowActions = createRawSnippet<[Row]>(() => ({
      render: () => '<div></div>',
      setup: (node) => {
        const word = createRawSnippet(() => ({ render: () => '<span>Go</span>' }));
        const mounted = [
          mount(Button, { target: node, props: { children: word } }),
          mount(Button, { target: node, props: { children: word } }),
          mount(MenuButton, { target: node, props: { label: 'More', items: [] } }),
        ];
        return () => mounted.forEach((m) => unmount(m));
      },
    }));
    render(ResponsiveList<Row>, props({ actions: rowActions }));
    const first = screen.getAllByRole('listitem')[0];
    expect(within(first).getAllByRole('button')).toHaveLength(3);
    expect(within(first).getByRole('button', { name: 'More' })).toBeInTheDocument();
  });
});
