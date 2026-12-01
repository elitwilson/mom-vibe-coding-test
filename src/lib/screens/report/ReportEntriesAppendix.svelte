<script lang="ts">
  import type { EntryRow } from '../../domain/report-figures';
  import { entryTableRows } from './ReportEntries.svelte';
  import { ENTRIES_HEADERS, ENTRIES_TITLE, appendixHeading } from './report-text';
  import ReportTable from './ReportTable.svelte';

  let { name, rows }: { name: string; rows: readonly EntryRow[] } = $props();

  const headingId = $props.id();
</script>

<section
  data-paper-only
  data-report-appendix
  aria-labelledby={headingId}
  class="flex flex-col gap-3"
>
  <h2 id={headingId} class="text-xl font-bold text-ink">{appendixHeading(name)}</h2>
  <ReportTable caption={ENTRIES_TITLE} headers={ENTRIES_HEADERS} rows={entryTableRows(rows)} />
</section>
