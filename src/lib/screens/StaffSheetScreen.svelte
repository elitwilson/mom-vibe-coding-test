<script lang="ts">
  import PageHeader from '../components/PageHeader.svelte';
  import type { Student } from '../domain/model';
  import type { StudentLog } from '../domain/student-log';
  import type { Router } from '../navigation/router';
  import { hrefFor } from '../navigation/routes';
  import type { Notices } from './notice.svelte';

  // router is part of the shared screen props; this screen navigates only through links.
  let { student }: { log: StudentLog; router: Router; student: Student; notices: Notices } =
    $props();
</script>

<div class="flex flex-col gap-6">
  <PageHeader
    title="Staff recording sheet for {student.label}"
    back={{
      href: hrefFor({ name: 'student', studentId: student.id }),
      label: `Back to ${student.label}`,
    }}
  />
</div>
