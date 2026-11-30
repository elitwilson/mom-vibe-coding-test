<script lang="ts">
  import Button from '../components/Button.svelte';
  import StudentPageFrame from './StudentPageFrame.svelte';
  import type { StudentLog } from '../domain/student-log';
  import type { Student } from '../domain/model';
  import { hrefFor } from '../navigation/routes';
  import type { Router } from '../navigation/router';
  import { downloadStudentLog, savedAsMessage } from '../browser/download';
  import type { Notices } from './notice.svelte';

  // The single place later work fills the frame's areas (primaryAction, links, management and
  // main content snippets). notices is unused here until a student-page action reports a result.
  let { student }: { log: StudentLog; router: Router; student: Student; notices: Notices } =
    $props();

  let status = $state('');
</script>

<StudentPageFrame {student}>
  {#snippet management()}
    <Button href={hrefFor({ name: 'skills', studentId: student.id })}>Skills</Button>
    <Button
      icon="download"
      onclick={() => {
        status = savedAsMessage(downloadStudentLog(student));
      }}
    >
      Download log for Excel (.csv)
    </Button>
    <p role="status">{status}</p>
  {/snippet}
</StudentPageFrame>
