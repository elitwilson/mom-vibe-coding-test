<script lang="ts">
  import { flushSync } from 'svelte';
  import Button from '../components/Button.svelte';
  import Dialog from '../components/Dialog.svelte';
  import TextField from '../components/TextField.svelte';
  import type { Student } from '../domain/model';
  import type { StudentLog } from '../domain/student-log';
  import { checkStudentLabel, MAX_LABEL_LENGTH } from '../domain/student-label';
  import { createNewStudent } from '../domain/student-setup';

  let {
    open = $bindable(),
    log,
    onadded,
  }: {
    open: boolean;
    log: StudentLog;
    onadded: (student: Student, outcome: 'saved' | 'kept-for-session') => void;
  } = $props();

  let label = $state('');
  let error = $state<string | undefined>();

  const REFUSED = 'Enter a different student label.';

  // Each opening starts from an empty field with no error.
  $effect(() => {
    if (open) {
      label = '';
      error = undefined;
    }
  });

  function submit(e: SubmitEvent) {
    e.preventDefault();
    const check = checkStudentLabel(label, log.students);
    if (!check.ok) {
      error = REFUSED;
      return;
    }
    const student = createNewStudent(check.label);
    const result = log.addStudent(student);
    if (result.outcome === 'refused') {
      error = REFUSED;
      return;
    }
    open = false;
    // Close (and restore focus to the opener) before the caller navigates away.
    flushSync();
    onadded(student, result.outcome);
  }
</script>

<Dialog bind:open title="Add a student">
  <form onsubmit={submit} class="flex flex-col gap-6">
    <TextField
      label="New student label"
      bind:value={label}
      {error}
      maxlength={MAX_LABEL_LENGTH}
      autocomplete="off"
      placeholder="Student A"
      data-initial-focus
    />
    <div class="flex flex-col gap-2 md:flex-row md:justify-end">
      <Button variant="primary" type="submit">Add student</Button>
      <Button onclick={() => (open = false)}>Cancel</Button>
    </div>
  </form>
</Dialog>
