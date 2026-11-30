<script lang="ts">
  import Button from '../components/Button.svelte';
  import TextField from '../components/TextField.svelte';
  import { isLocalDateTime } from '../domain/model';
  import { formatLocalDateTime } from '../domain/student-summary';

  let {
    localDateTime,
    editing = $bindable(),
    onchange,
  }: {
    localDateTime: string | null;
    editing: boolean;
    onchange: (value: string) => void;
  } = $props();

  const fieldId = $props.id();
  let wrapper: HTMLDivElement | undefined = $state();

  $effect(() => {
    if (editing) wrapper?.querySelector('input')?.focus();
  });
</script>

<div class="flex flex-col gap-2">
  <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
    <p>
      {isLocalDateTime(localDateTime)
        ? formatLocalDateTime(localDateTime)
        : 'Time fills in on your first tap'}
    </p>
    {#if localDateTime !== null}
      <Button aria-expanded={editing} aria-controls={fieldId} onclick={() => (editing = !editing)}>
        {editing ? 'Done' : 'Change time'}
      </Button>
    {/if}
  </div>
  <div id={fieldId} bind:this={wrapper}>
    {#if editing}
      <TextField
        type="datetime-local"
        label="Episode date and time"
        value={localDateTime ?? ''}
        oninput={(e) => onchange(e.currentTarget.value)}
      />
    {/if}
  </div>
</div>
