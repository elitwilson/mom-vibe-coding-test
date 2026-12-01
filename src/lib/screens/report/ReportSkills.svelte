<script lang="ts">
  import { SKILLS_TABLE_HEADERS, type SkillsSection } from '../../domain/report-skills';
  import ReportTable from './ReportTable.svelte';

  // Distinct from the section heading so the table's scroll region is not a duplicate landmark name.
  const SKILLS_TABLE_CAPTION = 'Where and when each skill was recorded';

  let { section }: { section: SkillsSection } = $props();

  const headingId = $props.id();
  const tableRows = $derived(
    section.rows.map((r) => [r.skill, r.whereAndWhen, r.usedWithoutHitting, r.hitAndAlsoTried]),
  );
</script>

<section aria-labelledby={headingId} class="flex flex-col gap-3">
  <h2 id={headingId} class="text-xl font-semibold">{section.heading}</h2>
  <p class="text-base text-ink">{section.teaching}</p>
  {#if section.rows.length > 0}
    <ReportTable caption={SKILLS_TABLE_CAPTION} headers={SKILLS_TABLE_HEADERS} rows={tableRows} />
  {/if}
  {#if section.effort !== null}
    <p class="text-base text-ink">{section.effort}</p>
  {/if}
  {#if section.practice !== null}
    <p class="text-base text-ink">{section.practice}</p>
  {/if}
  {#if section.noAttempts !== null}
    <p class="text-base text-ink">{section.noAttempts}</p>
  {/if}
</section>
