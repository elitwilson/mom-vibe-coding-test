<script lang="ts">
  import { formatLocalDate } from '../../domain/report-range';
  import type { SummaryCount } from '../../domain/report-figures';
  import { SUMMARY_PARAGRAPH } from './report-text';
  import TeacherOnly from './TeacherOnly.svelte';

  type Props = {
    fullName: string;
    /** `YYYY-MM-DD` bounds, as returned by displayedRange. */
    range: { from: string; through: string };
    finding: string;
    counts: readonly SummaryCount[];
    locale?: string;
  };

  let { fullName, range, finding, counts, locale }: Props = $props();

  const headingId = $props.id();
</script>

<section aria-labelledby={headingId} class="flex flex-col gap-3">
  <h2 id={headingId} class="text-xl font-semibold">{fullName} · Summary</h2>
  <p class="text-base text-ink">
    {formatLocalDate(range.from, locale)} through {formatLocalDate(range.through, locale)}
  </p>
  <p class="text-base text-ink">{SUMMARY_PARAGRAPH}</p>
  <TeacherOnly>
    <p class="text-base text-ink">{finding}</p>
  </TeacherOnly>
  <ul class="grid grid-cols-2 gap-4 border-y border-border py-3 sm:grid-cols-4">
    {#each counts as c (c.label)}
      <li>
        <span class="block text-2xl font-semibold">{c.count}</span>
        <span class="text-sm text-ink-muted">{c.label}</span>
      </li>
    {/each}
  </ul>
</section>
