<script lang="ts" generics="T">
  import { MediaQuery } from 'svelte/reactivity';
  import type { Snippet } from 'svelte';
  import { WIDE_QUERY } from './media';
  import type { ListColumn } from './types';

  let {
    items,
    key,
    caption,
    primaryHeader,
    primary,
    columns,
    actionsHeader,
    actions,
  }: {
    items: T[];
    key: (item: T) => string;
    caption: string;
    primaryHeader: string;
    primary: Snippet<[T]>;
    columns: ListColumn<T>[];
    actionsHeader: string;
    actions: Snippet<[T]>;
  } = $props();

  const wide = new MediaQuery(WIDE_QUERY);
</script>

{#if items.length > 0}
  {#if wide.current}
    <table class="w-full border-collapse bg-surface text-left text-base">
      <caption class="sr-only">{caption}</caption>
      <thead class="bg-surface-muted text-sm text-ink-muted">
        <tr>
          <th scope="col" class="px-4 py-3 font-semibold">{primaryHeader}</th>
          {#each columns as column (column.header)}
            <th scope="col" class="px-4 py-3 font-semibold">{column.header}</th>
          {/each}
          <th scope="col" class="sr-only">{actionsHeader}</th>
        </tr>
      </thead>
      <tbody>
        {#each items as item (key(item))}
          <tr class="border-t border-border">
            <th scope="row" class="px-4 py-3 text-left font-semibold">{@render primary(item)}</th>
            {#each columns as column (column.header)}
              <td class="px-4 py-3">{@render column.cell(item)}</td>
            {/each}
            <td class="px-4 py-3">
              <div class="flex flex-wrap justify-end gap-2">{@render actions(item)}</div>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <ul aria-label={caption} class="flex flex-col gap-3">
      {#each items as item (key(item))}
        <li class="flex flex-col gap-2 rounded-lg border border-border bg-surface p-4">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0 flex-1 break-words text-lg font-semibold">
              {@render primary(item)}
            </div>
            <div class="flex shrink-0 flex-wrap justify-end gap-2">{@render actions(item)}</div>
          </div>
          <dl class="flex flex-col gap-1 text-base">
            {#each columns as column (column.header)}
              <div class="flex flex-wrap gap-2">
                <dt class="text-ink-muted">{column.header}</dt>
                <dd>{@render column.cell(item)}</dd>
              </div>
            {/each}
          </dl>
        </li>
      {/each}
    </ul>
  {/if}
{/if}
