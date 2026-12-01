<script lang="ts">
  import Button from '../../components/Button.svelte';
  import { tick } from 'svelte';
  import Checkbox from '../../components/Checkbox.svelte';
  import TextField from '../../components/TextField.svelte';
  import {
    COMMENTS_PLACEHOLDER,
    COMMENTS_TITLE,
    INCLUDE_COMMENTS_LABEL,
    INCLUDE_ENTRIES_LABEL,
    PRINT_BUTTON_LABEL,
    PRINT_HELP_BEFORE,
    PRINT_HELP_UNAVAILABLE,
    SAVE_COPY_LABEL,
    printableSavedHelp,
  } from './report-text';

  type Props = {
    /** True when the range has no entries: disables Print report. */
    disabled: boolean;
    /** Downloads the printable copy and returns its filename. */
    onsave: () => string;
    includeEntries?: boolean;
    includeComments?: boolean;
    comments?: string;
    /** Text of the print help status line, '' for none. The screen clears it when the report is redrawn. */
    help?: string;
  };

  let {
    disabled,
    onsave,
    includeEntries = $bindable(false),
    includeComments = $bindable(false),
    comments = $bindable(''),
    help = $bindable(''),
  }: Props = $props();

  const fieldId = $props.id();

  async function focusFieldWhenChecked(
    e: Event & { currentTarget: EventTarget & HTMLInputElement },
  ) {
    if (!e.currentTarget.checked) return;
    await tick();
    document.getElementById(fieldId)?.focus();
  }

  function save() {
    if (disabled) return;
    help = printableSavedHelp(onsave());
  }

  function print() {
    if (disabled) return;
    help = PRINT_HELP_BEFORE;
    try {
      window.print();
    } catch {
      help = PRINT_HELP_UNAVAILABLE;
    }
  }
</script>

<div class="flex flex-col gap-2">
  <div class="flex flex-wrap items-center gap-4">
    <Button variant="primary" {disabled} onclick={print}>{PRINT_BUTTON_LABEL}</Button>
    <Button variant="secondary" {disabled} onclick={save}>{SAVE_COPY_LABEL}</Button>
    <Checkbox
      label={INCLUDE_COMMENTS_LABEL}
      bind:checked={includeComments}
      onchange={focusFieldWhenChecked}
    />
    <Checkbox label={INCLUDE_ENTRIES_LABEL} bind:checked={includeEntries} />
  </div>
  {#if includeComments}
    <div class="max-w-xl">
      <TextField
        multiline
        rows={3}
        id={fieldId}
        label={COMMENTS_TITLE}
        placeholder={COMMENTS_PLACEHOLDER}
        autocomplete="off"
        bind:value={comments}
      />
    </div>
  {/if}
  <p role="status" class="text-sm text-ink-muted">
    {#if help}{help}{/if}
  </p>
</div>
