<script lang="ts">
  import StudentPageFrame from './StudentPageFrame.svelte';
  import type { StudentLog } from '../domain/student-log';
  import type { Student } from '../domain/model';
  import type { Router } from '../navigation/router';

  // The single place later work fills the frame's areas (primaryAction, links, management and
  // main content snippets). Nothing is filled yet.
  let { student }: { log: StudentLog; router: Router; student: Student } = $props();
</script>

<StudentPageFrame {student} />
