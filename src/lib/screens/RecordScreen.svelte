<script lang="ts">
  import PageHeader from '../components/PageHeader.svelte';
  import StorageStatus from '../components/StorageStatus.svelte';
  import type { Student } from '../domain/model';
  import type { StudentLog } from '../domain/student-log';
  import type { Router } from '../navigation/router';
  import { hrefFor } from '../navigation/routes';
  import type { Notices } from './notice.svelte';

  // router and notices are shared screen props; later work registers a leave guard and shows notices.
  let { log, student }: { log: StudentLog; router: Router; student: Student; notices: Notices } =
    $props();

  let status = $state('');
</script>

<div class="flex flex-col gap-6">
  <PageHeader
    title="Record an episode for {student.label}"
    back={{
      href: hrefFor({ name: 'student', studentId: student.id }),
      label: `Back to ${student.label}`,
    }}
  />
  <p role="status">{status}</p>
  <StorageStatus {log} />
</div>
