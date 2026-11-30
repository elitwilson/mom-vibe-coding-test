<script lang="ts">
  import Button from '../components/Button.svelte';
  import StudentPageFrame from './StudentPageFrame.svelte';
  import type { StudentLog } from '../domain/student-log';
  import type { Student } from '../domain/model';
  import { hrefFor } from '../navigation/routes';
  import type { Router } from '../navigation/router';
  import { downloadStudentLog, savedAsMessage } from '../browser/download';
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

  let status = $state('');
  let deleteOpen = $state(false);

  // Synchronous: notice first, then replace (not navigate), so App never sees a student route with
  // a missing id and the notice survives the one route change.
  function onStudentDeleted(label: string): void {
    notices.show(studentDeletedMessage(label));
    router.replace({ name: 'home' });
  }
</script>

<StudentPageFrame {student}>
  {#snippet primaryAction()}
    <Button variant="primary" icon="plus" href={hrefFor({ name: 'record', studentId: student.id })}>
      Record an episode
    </Button>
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
    <p role="status">{status}</p>
    <DeleteStudentDialog bind:open={deleteOpen} {log} {student} ondeleted={onStudentDeleted} />
  {/snippet}
</StudentPageFrame>
