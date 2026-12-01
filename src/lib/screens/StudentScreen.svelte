<script lang="ts">
  import Button from '../components/Button.svelte';
  import ResponsiveList from '../components/ResponsiveList.svelte';
  import { outcomeText } from '../domain/episode-text';
  import { sortEpisodesNewestFirst } from '../domain/episode-order';
  import { formatLocalDateTime } from '../domain/student-summary';
  import StudentPageFrame from './StudentPageFrame.svelte';
  import type { StudentLog } from '../domain/student-log';
  import { JUST_BEFORE_LABELS, SETTING_LABELS, type Episode, type Student } from '../domain/model';
  import { hrefFor } from '../navigation/routes';
  import type { Router } from '../navigation/router';
  import { DOWNLOAD_CONTENTS_NOTE, downloadStudentLog, savedAsMessage } from '../browser/download';
  import { studentDeletedMessage } from '../domain/delete-student-messages';
  import type { Notices } from './notice.svelte';
  import DeleteStudentDialog from './DeleteStudentDialog.svelte';

  // The single place later work fills the frame's areas (primaryAction, links, management and
  // main content snippets).
  let {
    log,
    router,
    student,
    notices,
  }: { log: StudentLog; router: Router; student: Student; notices: Notices } = $props();

  const headingId = $props.id();
  const episodes = $derived(sortEpisodesNewestFirst(student.episodes));

  let status = $state('');
  let deleteOpen = $state(false);

  // Synchronous: notice first, then replace (not navigate), so App never sees a student route with
  // a missing id and the notice survives the one route change.
  function onStudentDeleted(label: string): void {
    notices.show(studentDeletedMessage(label));
    router.replace({ name: 'home' });
  }
</script>

{#snippet primary(e: Episode)}{formatLocalDateTime(e.localDateTime)}{/snippet}
{#snippet setting(e: Episode)}{SETTING_LABELS[e.setting]}{/snippet}
{#snippet justBefore(e: Episode)}{JUST_BEFORE_LABELS[e.justBefore]}{/snippet}
{#snippet outcome(e: Episode)}{outcomeText(e)}{/snippet}
{#snippet actions(e: Episode)}
  <Button
    href={hrefFor({ name: 'episode', studentId: student.id, episodeId: e.id })}
    icon="edit"
    aria-label="Edit episode from {formatLocalDateTime(e.localDateTime)}"
  >
    Edit
  </Button>
{/snippet}

<StudentPageFrame {student}>
  {#snippet primaryAction()}
    <Button variant="primary" icon="plus" href={hrefFor({ name: 'record', studentId: student.id })}>
      Record an episode
    </Button>
  {/snippet}
  {#snippet links()}
    <div class="flex flex-wrap items-center gap-2">
      <Button href={hrefFor({ name: 'report', studentId: student.id })}>Report</Button>
      <Button href={hrefFor({ name: 'staff-sheet', studentId: student.id })}>
        Staff recording sheet
      </Button>
    </div>
  {/snippet}
  {#snippet management()}
    <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
      <div class="flex flex-wrap items-center gap-2">
        <Button href={hrefFor({ name: 'skills', studentId: student.id })}>Skills</Button>
        <Button
          icon="download"
          onclick={() => {
            status = savedAsMessage(downloadStudentLog(student));
          }}
        >
          Download log for Excel (.csv)
        </Button>
      </div>
      <Button variant="danger-secondary" icon="trash" onclick={() => (deleteOpen = true)}>
        Delete student
      </Button>
    </div>
    <p class="text-sm text-ink-muted">{DOWNLOAD_CONTENTS_NOTE}</p>
    <p role="status">{status}</p>
    <DeleteStudentDialog bind:open={deleteOpen} {log} {student} ondeleted={onStudentDeleted} />
  {/snippet}
  <section aria-labelledby={headingId} class="flex flex-col gap-3">
    <h2 id={headingId} class="text-xl font-semibold">Episodes</h2>
    {#if episodes.length > 0}
      <ResponsiveList
        items={episodes}
        key={(e) => e.id}
        caption="Episodes"
        primaryHeader="When"
        {primary}
        columns={[
          { header: 'What was happening', cell: setting },
          { header: 'What happened just before', cell: justBefore },
          { header: 'What the student did', cell: outcome },
        ]}
        actionsHeader="Actions"
        {actions}
      />
    {:else}
      <p>No episodes recorded yet.</p>
    {/if}
  </section>
</StudentPageFrame>
