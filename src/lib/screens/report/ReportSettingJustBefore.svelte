<script lang="ts">
  import type { SettingJustBeforeRow } from '../../domain/report-figures';
  import { SETTING_JUST_BEFORE_HEADERS, SETTING_JUST_BEFORE_TITLE } from './report-text';
  import ReportTable from './ReportTable.svelte';

  let { rows }: { rows: readonly SettingJustBeforeRow[] } = $props();

  const tableRows = $derived(
    rows.map((r) => [r.setting, r.justBefore, r.hitOnly, r.skillOnly, r.both, r.total]),
  );
</script>

<details class="rounded-lg border border-border bg-surface">
  <summary class="flex min-h-target cursor-pointer items-center px-4 font-semibold">
    {SETTING_JUST_BEFORE_TITLE}
  </summary>
  <ReportTable
    caption={SETTING_JUST_BEFORE_TITLE}
    headers={SETTING_JUST_BEFORE_HEADERS}
    rows={tableRows}
  />
</details>
