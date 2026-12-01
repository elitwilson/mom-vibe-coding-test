<script lang="ts">
  import Button from '../components/Button.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import TextField from '../components/TextField.svelte';
  import type { Student } from '../domain/model';
  import { defaultRange } from '../domain/report-range';
  import { reportNames, reportView } from '../domain/report-view';
  import { hrefFor } from '../navigation/routes';
  import ReportChart from './report/ReportChart.svelte';
  import ReportComments from './report/ReportComments.svelte';
  import ReportChartNote from './report/ReportChartNote.svelte';
  import ReportEntries from './report/ReportEntries.svelte';
  import ReportEntriesAppendix from './report/ReportEntriesAppendix.svelte';
  import { downloadPrintableCopy } from '../browser/printable-copy';
  import ReportPaperControls from './report/ReportPaperControls.svelte';
  import { PRINT_TITLE } from './report/report-text';
  import ReportNextWeek from './report/ReportNextWeek.svelte';
  import ReportSettingJustBefore from './report/ReportSettingJustBefore.svelte';
  import ReportSkills from './report/ReportSkills.svelte';
  import ReportSummary from './report/ReportSummary.svelte';

  type Props = {
    student: Student;
    /** Shown in the screen's status line, e.g. "Showing a pretend log." */
    status?: string;
    back?: { href: string; label: string };
  };

  let { student, status, back }: Props = $props();

  // Names live only in component state; they are never stored or put in the address.
  let firstName = $state('');
  let lastName = $state('');

  // svelte-ignore state_referenced_locally
  const initial = defaultRange(student.episodes);
  let from = $state(initial.from);
  let through = $state(initial.through);
  // Until the teacher edits a date, the range follows the data so an episode added in
  // another window on a new date appears. After an edit the chosen dates stay fixed.
  let edited = $state(false);
  // Resets on every mount and is never stored.
  let includeEntries = $state(false);
  let includeComments = $state(false);
  let comments = $state('');
  // Cleared on user events only, so a range that follows new data never wipes it.
  let printHelp = $state('');
  // Save is disabled exactly when the print root is not rendered, so the root exists on click.
  let printRoot = $state<HTMLElement>();

  $effect.pre(() => {
    if (edited) return;
    const range = defaultRange(student.episodes);
    from = range.from;
    through = range.through;
  });

  const names = $derived(reportNames(firstName, lastName, student.label));
  const view = $derived(reportView(student, { from, through }, names));
  const backLink = $derived(
    back ?? {
      href: hrefFor({ name: 'student', studentId: student.id }),
      label: `Back to ${student.label}`,
    },
  );
</script>

<div class="flex min-w-0 flex-col gap-6">
  <PageHeader title="Report for {student.label}" back={backLink} />
  <p role="status">
    {#if status}{status}{/if}
  </p>
  {#if student.episodes.length === 0}
    <p class="text-base">No episodes have been recorded for {student.label} yet.</p>
    <div>
      <Button variant="primary" href={hrefFor({ name: 'record', studentId: student.id })}>
        Record an episode
      </Button>
    </div>
  {:else}
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-end gap-4">
        <div class="w-full sm:w-auto">
          <TextField
            label="First name (optional)"
            autocomplete="off"
            bind:value={firstName}
            oninput={() => (printHelp = '')}
          />
        </div>
        <div class="w-full sm:w-auto">
          <TextField
            label="Last name (optional)"
            autocomplete="off"
            bind:value={lastName}
            oninput={() => (printHelp = '')}
          />
        </div>
      </div>
      <div class="flex flex-wrap items-end gap-4">
        <div class="w-full sm:w-auto">
          <TextField
            type="date"
            label="From"
            bind:value={from}
            oninput={() => {
              edited = true;
              printHelp = '';
            }}
          />
        </div>
        <div class="w-full sm:w-auto">
          <TextField
            type="date"
            label="Through"
            bind:value={through}
            oninput={() => {
              edited = true;
              printHelp = '';
            }}
          />
        </div>
        <Button
          onclick={() => {
            edited = false;
            printHelp = '';
          }}
        >
          Show all dates
        </Button>
      </div>
      <ReportPaperControls
        disabled={view.kind !== 'report'}
        onsave={() => downloadPrintableCopy(printRoot!, student.label)}
        bind:includeEntries
        bind:includeComments
        bind:comments
        bind:help={printHelp}
      />
    </div>
    {#if view.kind === 'empty-range'}
      <p class="text-base">{view.message}</p>
    {:else if view.kind === 'report'}
      {@const content = view.content}
      <div
        bind:this={printRoot}
        data-print-root
        data-report-paper
        class="flex min-w-0 flex-col gap-6"
      >
        <h1 data-print-title data-paper-only>{PRINT_TITLE}</h1>
        <ReportSummary
          fullName={names.fullName}
          range={content.range}
          finding={content.finding}
          counts={content.counts}
        />
        {#if content.skills}
          <ReportSkills section={content.skills} />
        {/if}
        <ReportNextWeek suggestion={content.suggestion} />
        <ReportChartNote />
        <div data-report-charts class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {#each content.charts as chart (chart.kind)}
            <div class="min-w-0">
              <ReportChart kind={chart.kind} buckets={chart.buckets} text={chart.text} />
            </div>
          {/each}
        </div>
        {#if includeComments}
          <ReportComments {comments} />
        {/if}
        <div data-screen-only><ReportSettingJustBefore rows={content.settingJustBefore} /></div>
        <div data-screen-only><ReportEntries rows={content.entries} /></div>
        {#if includeEntries}
          <ReportEntriesAppendix name={names.fullName} rows={content.entries} />
        {/if}
      </div>
    {/if}
  {/if}
</div>
