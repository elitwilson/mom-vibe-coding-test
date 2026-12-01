<script lang="ts">
  import Button from '../components/Button.svelte';
  import Dialog from '../components/Dialog.svelte';
  import { DOWNLOAD_CONTENTS_NOTE, downloadStudentLog, savedAsMessage } from '../browser/download';
  import {
    DELETE_STUDENT_REFUSED,
    deleteStudentBody,
    deleteStudentConfirmText,
    deleteStudentTitle,
  } from '../domain/delete-student-messages';
  import type { Student } from '../domain/model';
  import type { StudentLog } from '../domain/student-log';

  let {
    open = $bindable(),
    log,
    student,
    ondeleted,
  }: {
    open: boolean;
    log: StudentLog;
    student: Student;
    ondeleted: (label: string) => void;
  } = $props();

  let message = $state('');

  // Each opening starts with an empty status line.
  $effect(() => {
    if (open) message = '';
  });

  function download(): void {
    message = savedAsMessage(downloadStudentLog(student));
  }

  // Synchronous end to end, so a caller that navigates in ondeleted does so before any re-render.
  function confirm(): void {
    const label = student.label;
    const result = log.removeStudent(student.id);
    if (result.outcome === 'refused') {
      if (result.reason === 'save-failed') message = DELETE_STUDENT_REFUSED;
      else open = false;
      return;
    }
    open = false;
    ondeleted(label);
  }
</script>

<Dialog bind:open title={deleteStudentTitle(student.label)} closeLabel="Close">
  <p>{deleteStudentBody(student.label, student.episodes.length)}</p>
  {#if student.episodes.length > 0}
    <p class="text-sm text-ink-muted">{DOWNLOAD_CONTENTS_NOTE}</p>
  {/if}
  <p role="status">{message}</p>
  {#snippet actions()}
    <Button data-initial-focus onclick={() => (open = false)}>Cancel</Button>
    {#if student.episodes.length > 0}
      <Button icon="download" onclick={download}>Download log for Excel</Button>
    {/if}
    <Button variant="danger" onclick={confirm}>{deleteStudentConfirmText(student.label)}</Button>
  {/snippet}
</Dialog>
