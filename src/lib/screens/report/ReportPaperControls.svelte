<script lang="ts">
  import Button from '../../components/Button.svelte';
  import Checkbox from '../../components/Checkbox.svelte';
  import {
    INCLUDE_ENTRIES_LABEL,
    PRINT_BUTTON_LABEL,
    PRINT_HELP_BEFORE,
    PRINT_HELP_UNAVAILABLE,
  } from './report-text';

  type Props = {
    /** True when the range has no entries: disables Print report. */
    disabled: boolean;
    includeEntries?: boolean;
  };

  let { disabled, includeEntries = $bindable(false) }: Props = $props();

  let help = $state('');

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
    <Checkbox label={INCLUDE_ENTRIES_LABEL} bind:checked={includeEntries} />
  </div>
  <p role="status" class="text-sm text-ink-muted">
    {#if help}{help}{/if}
  </p>
</div>
