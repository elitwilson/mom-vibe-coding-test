<script lang="ts">
  import { tick } from 'svelte';
  import Button from '../components/Button.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import ResponsiveList from '../components/ResponsiveList.svelte';
  import StorageStatus from '../components/StorageStatus.svelte';
  import type { MenuItem } from '../components/types';
  import { DOWNLOAD_CONTENTS_NOTE, downloadStudentLog, savedAsMessage } from '../browser/download';
  import { studentDeletedMessage } from '../domain/delete-student-messages';
  import type { Student } from '../domain/model';
  import {
    episodeCountText,
    lastEpisodeText,
    sortStudentsByLabel,
  } from '../domain/student-summary';
  import type { StudentLog } from '../domain/student-log';
  import { hrefFor } from '../navigation/routes';
  import type { Router } from '../navigation/router';
  import AddStudentDialog from './AddStudentDialog.svelte';
  import DeleteStudentDialog from './DeleteStudentDialog.svelte';
  import type { Notices } from './notice.svelte';
  import RestoreStudent from './RestoreStudent.svelte';
  import StudentRowActions from './StudentRowActions.svelte';

  let {
    log,
    router,
    students,
    notices,
  }: {
    log: StudentLog;
    router: Router;
    students: readonly Student[];
    notices: Notices;
  } = $props();

  let addOpen = $state(false);
  let status = $state('');
  let deleteId = $state<string | null>(null);
  let deleteOpen = $state(false);
  let root: HTMLDivElement | undefined = $state();

  const sorted = $derived(sortStudentsByLabel(students));
  // Looked up live so the dialog always shows the current entry count, and unmounts if the student goes.
  const deleteTarget = $derived(students.find((s) => s.id === deleteId));

  // Extension point: a row's "More" menu entries. Dialogs those entries open belong in this screen.
  function rowMenuItems(student: Student): MenuItem[] {
    return [
      {
        label: 'Skills',
        onselect: () => void router.navigate({ name: 'skills', studentId: student.id }),
      },
      {
        label: 'Staff recording sheet',
        onselect: () => void router.navigate({ name: 'staff-sheet', studentId: student.id }),
      },
      {
        label: 'Download log for Excel (.csv)',
        onselect: () => {
          status = `${savedAsMessage(downloadStudentLog(student))} ${DOWNLOAD_CONTENTS_NOTE}`;
        },
      },
      {
        label: 'Delete',
        tone: 'danger',
        onselect: () => {
          deleteId = student.id;
          deleteOpen = true;
        },
      },
    ];
  }

  // Runs after tick() so it wins over Dialog restoring focus to the deleted row's menu button.
  async function onStudentDeleted(label: string): Promise<void> {
    status = studentDeletedMessage(label);
    deleteId = null;
    await tick();
    const target =
      root?.querySelector<HTMLElement>('a[href^="#/students/"]') ??
      root?.querySelector<HTMLElement>('h1');
    if (target && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target?.focus();
  }

  function openAddStudent(): void {
    addOpen = true;
  }

  // The notice is shown before navigating so it appears on the screen navigated to.
  function onadded(student: Student, outcome: 'saved' | 'kept-for-session'): void {
    notices.show(
      outcome === 'saved' ? `${student.label} added.` : `${student.label} added for this session.`,
    );
    void router.navigate({ name: 'skills', studentId: student.id });
  }
</script>

<div class="flex flex-col gap-6" bind:this={root}>
  <PageHeader title="Students">
    {#snippet actions()}
      {#if students.length > 0}
        <Button variant="primary" icon="plus" onclick={openAddStudent}>Add student</Button>
      {/if}
      <RestoreStudent {log} onresult={(message) => (status = message)} />
    {/snippet}
  </PageHeader>
  <p role="status">{status}</p>
  {#if students.length === 0}
    <p>
      Safe Hands Log keeps a simple record of a student's hitting and their use of replacement
      skills, so you can share a clear picture with their family.
    </p>
    <div class="flex flex-wrap gap-3">
      <Button variant="primary" onclick={openAddStudent}>Add your first student</Button>
      <Button href={hrefFor({ name: 'sample-report' })}>See a sample report</Button>
    </div>
  {:else}
    <ResponsiveList
      items={sorted}
      key={(s) => s.id}
      caption="Students"
      primaryHeader="Student"
      {primary}
      columns={[
        { header: 'Episodes', cell: episodes },
        { header: 'Last episode', cell: lastEpisode },
      ]}
      actionsHeader="Actions"
      {actions}
    />
  {/if}
  <StorageStatus {log} />
</div>

<AddStudentDialog bind:open={addOpen} {log} {onadded} />
{#if deleteTarget}
  <DeleteStudentDialog
    bind:open={deleteOpen}
    {log}
    student={deleteTarget}
    ondeleted={onStudentDeleted}
  />
{/if}

{#snippet primary(student: Student)}
  <a
    href={hrefFor({ name: 'student', studentId: student.id })}
    class="flex min-h-target min-w-target items-center text-primary underline"
  >
    {student.label}
  </a>
{/snippet}

{#snippet episodes(student: Student)}
  {episodeCountText(student.episodes.length)}
{/snippet}

{#snippet lastEpisode(student: Student)}
  {lastEpisodeText(student)}
{/snippet}

{#snippet actions(student: Student)}
  <StudentRowActions {student} menuItems={rowMenuItems(student)} {directActions} />
{/snippet}

{#snippet directActions(student: Student)}
  <!-- A column wrapper stretches the button to the row's width on a phone, where it is the row's
       first line of actions; from 48rem it sizes to its text. -->
  <div class="flex flex-col max-md:w-full">
    <Button
      variant="primary"
      href={hrefFor({ name: 'record', studentId: student.id })}
      aria-label="Record an episode for {student.label}"
    >
      Record an episode
    </Button>
  </div>
  <Button
    href={hrefFor({ name: 'report', studentId: student.id })}
    aria-label="Report for {student.label}"
  >
    Report
  </Button>
{/snippet}
