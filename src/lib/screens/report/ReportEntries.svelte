<script lang="ts" module>
  import type { EntryRow } from '../../domain/report-figures';

  /** Shared with the print appendix so the two tables cannot drift apart. */
  export function entryTableRows(rows: readonly EntryRow[]): string[][] {
    return rows.map((r) => [
      r.date,
      r.weekday,
      r.time,
      r.setting,
      r.justBefore,
      r.outcome,
      r.skill,
    ]);
  }
</script>

<script lang="ts">
  import { ENTRIES_HEADERS, ENTRIES_TITLE } from './report-text';
  import ReportTable from './ReportTable.svelte';

  let { rows }: { rows: readonly EntryRow[] } = $props();

  const tableRows = $derived(entryTableRows(rows));
</script>

<details class="rounded-lg border border-border bg-surface">
  <summary class="flex min-h-target cursor-pointer items-center px-4 font-semibold">
    {ENTRIES_TITLE}
  </summary>
  <ReportTable caption={ENTRIES_TITLE} headers={ENTRIES_HEADERS} rows={tableRows} />
</details>
