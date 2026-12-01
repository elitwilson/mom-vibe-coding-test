<script lang="ts">
  import BarChart from '../../components/BarChart.svelte';
  import type { ChartBucket, ChartKind } from '../../domain/report-figures';
  import type { ChartText } from '../../domain/report-charts';
  import { CHART_TITLES } from './report-text';

  type Props = { kind: ChartKind; buckets: readonly ChartBucket[]; text: ChartText };

  let { kind, buckets, text }: Props = $props();

  const headingId = $props.id();
  const title = $derived(CHART_TITLES[kind]);
</script>

<section
  aria-labelledby={headingId}
  class="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4"
>
  <h2 id={headingId} class="text-lg font-semibold">{title}</h2>
  <BarChart label={title} items={buckets} />
  <p class="font-semibold">{text.caption}</p>
  <p class="text-sm">{text.purpose}</p>
  {#if text.guidance !== null}
    <p class="text-sm">{text.guidance}</p>
  {/if}
</section>
