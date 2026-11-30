<script lang="ts">
  import { flushSync } from 'svelte';
  import Button from '../components/Button.svelte';
  import Dialog from '../components/Dialog.svelte';
  import TextField from '../components/TextField.svelte';
  import { importStudentCsv } from '../domain/csv';
  import type { Student } from '../domain/model';
  import { applyRestore, decideRestore } from '../domain/restore';
  import {
    RESTORE_CHOOSE_DIFFERENT_LABEL,
    RESTORE_UNREADABLE_FILE,
    restoreResultMessage,
  } from '../domain/restore-messages';
  import { checkStudentLabel, MAX_LABEL_LENGTH } from '../domain/student-label';
  import type { StudentLog } from '../domain/student-log';

  let { log, onresult }: { log: StudentLog; onresult: (message: string) => void } = $props();

  let input: HTMLInputElement | undefined = $state();

  // The file being restored, and the label typed for it when it had to be renamed.
  let pending: { imported: Student; label?: string } | null = null;
  let confirmFor = $state<Student | null>(null);
  let confirmOpen = $state(false);
  let clashesWith = $state<Student | null>(null);
  let importedLabel = $state('');
  let labelOpen = $state(false);
  let value = $state('');
  let error = $state<string | undefined>();
  // Runs once the label dialog has finished closing, so the replace dialog's recorded opener
  // is the Restore button rather than the detached text field.
  let afterLabelClose: (() => void) | null = null;

  async function onchange(): Promise<void> {
    const file = input?.files?.[0];
    if (input) input.value = '';
    if (!file) return;
    let text: string;
    try {
      text = await file.text();
    } catch {
      onresult(RESTORE_UNREADABLE_FILE);
      return;
    }
    const result = importStudentCsv(text);
    if (!result.ok) {
      onresult(result.message);
      return;
    }
    decide(result.student);
  }

  function decide(imported: Student, label?: string): void {
    const outcome = decideRestore(
      label === undefined ? imported : { ...imported, label },
      log.students,
    );
    pending = { imported, label };
    if (outcome.kind === 'new') {
      apply('new');
    } else if (outcome.kind === 'replace') {
      confirmFor = outcome.existing;
      confirmOpen = true;
    } else {
      clashesWith = outcome.clashesWith;
      importedLabel = imported.label;
      value = '';
      error = undefined;
      labelOpen = true;
    }
  }

  function apply(kind: 'new' | 'replace'): void {
    if (!pending) return;
    const { imported, label } = pending;
    const existingLabel = confirmFor?.label;
    pending = null;
    confirmOpen = false;
    labelOpen = false;
    flushSync();
    const result = applyRestore(log, imported, label === undefined ? {} : { label });
    onresult(restoreResultMessage(result, { kind, label: label ?? imported.label, existingLabel }));
  }

  function submitLabel(e: SubmitEvent): void {
    e.preventDefault();
    if (!pending) return;
    const check = checkStudentLabel(value, log.students, { exceptId: pending.imported.id });
    if (!check.ok) {
      error = RESTORE_CHOOSE_DIFFERENT_LABEL;
      return;
    }
    const imported = pending.imported;
    afterLabelClose = () => decide(imported, check.label);
    pending = null;
    labelOpen = false;
  }

  function labelClosed(): void {
    if (afterLabelClose) {
      const next = afterLabelClose;
      afterLabelClose = null;
      next();
    } else {
      pending = null;
    }
  }

  function confirmClosed(): void {
    confirmFor = null;
    pending = null;
  }
</script>

<Button icon="upload" onclick={() => input?.click()}>Restore from a downloaded file</Button>
<input
  type="file"
  accept=".csv,text/csv"
  class="sr-only"
  tabindex="-1"
  aria-hidden="true"
  bind:this={input}
  onchange={() => void onchange()}
/>

<Dialog
  bind:open={confirmOpen}
  title={`Replace ${confirmFor?.label ?? ''}?`}
  closeLabel="Close"
  onclose={confirmClosed}
>
  <p>
    The downloaded file is a log for {confirmFor?.label}. Restoring it replaces {confirmFor?.label}'s
    skills and entries on this device with the ones in the file. This cannot be undone.
  </p>
  {#snippet actions()}
    <Button onclick={() => (confirmOpen = false)} data-initial-focus>Cancel</Button>
    <Button variant="danger" onclick={() => apply('replace')}>Replace {confirmFor?.label}</Button>
  {/snippet}
</Dialog>

<Dialog
  bind:open={labelOpen}
  title="Choose a different label"
  closeLabel="Close"
  onclose={labelClosed}
>
  <!-- Rendered only while open so the closed dialog's field cannot be found by label. -->
  {#if labelOpen}
    <form onsubmit={submitLabel} class="flex flex-col gap-6">
      <p>
        The downloaded log is for {importedLabel}, but {clashesWith?.label} is already a student on this
        device. Enter a different label to restore it under.
      </p>
      <TextField
        label="New student label"
        bind:value
        {error}
        maxlength={MAX_LABEL_LENGTH}
        autocomplete="off"
        data-initial-focus
      />
      <div class="flex flex-col gap-2 md:flex-row md:justify-end">
        <Button variant="primary" type="submit">Restore</Button>
        <Button onclick={() => (labelOpen = false)}>Cancel</Button>
      </div>
    </form>
  {/if}
</Dialog>
