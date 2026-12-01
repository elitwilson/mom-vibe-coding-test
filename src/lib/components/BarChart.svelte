<script lang="ts">
  import type { BarChartItem } from './types';

  type Props = {
    /** Accessible name of the chart, e.g. the section heading text. */
    label: string;
    /** Rows in display order. */
    items: readonly BarChartItem[];
  };

  let { label, items }: Props = $props();

  const max = $derived(Math.max(1, ...items.map((i) => i.count)));
</script>

<ul aria-label={label}>
  {#each items as item, i (i)}
    <li class="flex items-center gap-2 text-sm text-ink">
      <span class="min-w-0 flex-1 break-words">{item.label}</span>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        class="block h-2.5 w-2/5 shrink-0"
      >
        <rect data-chart-track x="0" y="0" width="100" height="10" class="fill-border" />
        {#if item.count > 0}
          <rect
            data-chart-bar
            x="0"
            y="0"
            width={(100 * item.count) / max}
            height="10"
            class="fill-primary"
          />
        {/if}
      </svg>
      <span class="w-10 shrink-0 text-right font-semibold tabular-nums">{item.count}</span>
    </li>
  {/each}
</ul>
