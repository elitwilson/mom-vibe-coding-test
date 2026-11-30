<script lang="ts">
  import Button from '../components/Button.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import ResponsiveList from '../components/ResponsiveList.svelte';
  import StorageStatus from '../components/StorageStatus.svelte';
  import type { MenuItem } from '../components/types';
  import type { Student } from '../domain/model';
  import {
    episodeCountText,
    lastEpisodeText,
    sortStudentsByLabel,
  } from '../domain/student-summary';
  import type { StudentLog } from '../domain/student-log';
  import { hrefFor } from '../navigation/routes';
  import type { Router } from '../navigation/router';
  import StudentRowActions from './StudentRowActions.svelte';

  let { log, students }: { log: StudentLog; router: Router; students: readonly Student[] } =
    $props();

  const sorted = $derived(sortStudentsByLabel(students));

  // Extension point: a row's "More" menu entries (e.g. skills, download, delete). Dialogs those
  // entries open belong in this screen.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  function rowMenuItems(student: Student): MenuItem[] {
    return [];
  }

  // Extension point: opens the add-student flow from the empty state.
  function openAddStudent(): void {}
</script>

<div class="flex flex-col gap-6">
  <!-- The header's actions area is left free for a later add or restore action. -->
  <PageHeader title="Students" />
  <StorageStatus {log} />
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
