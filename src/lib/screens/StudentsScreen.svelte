<script lang="ts">
  import Button from '../components/Button.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import ResponsiveList from '../components/ResponsiveList.svelte';
  import StorageStatus from '../components/StorageStatus.svelte';
  import type { MenuItem } from '../components/types';
  import { downloadStudentLog, savedAsMessage } from '../browser/download';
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

  const sorted = $derived(sortStudentsByLabel(students));

  // Extension point: a row's "More" menu entries. Dialogs those entries open belong in this screen.
  function rowMenuItems(student: Student): MenuItem[] {
    return [
      {
        label: 'Skills',
        onselect: () => void router.navigate({ name: 'skills', studentId: student.id }),
      },
      {
        label: 'Download log for Excel (.csv)',
        onselect: () => {
          status = savedAsMessage(downloadStudentLog(student));
        },
      },
    ];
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

<div class="flex flex-col gap-6">
  <PageHeader title="Students">
    {#snippet actions()}
      {#if students.length > 0}
        <Button variant="primary" icon="plus" onclick={openAddStudent}>Add student</Button>
      {/if}
      <RestoreStudent {log} onresult={(message) => (status = message)} />
    {/snippet}
  </PageHeader>
  <StorageStatus {log} />
  <p role="status">{status}</p>
  {#if students.length === 0}
    <p>
      Safe Hands Log keeps a simple record of a student's hitting and their use of replacement
      skills, so you can share a clear picture with their family.
    </p>
    <div>
      <Button variant="primary" onclick={openAddStudent}>Add your first student</Button>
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
</div>

<AddStudentDialog bind:open={addOpen} {log} {onadded} />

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
  <!-- Extension point: pass a directActions snippet here for per-row buttons. -->
  <StudentRowActions {student} menuItems={rowMenuItems(student)} />
{/snippet}
