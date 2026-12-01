<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';

  let {
    label,
    value = $bindable(''),
    hint,
    error,
    type = 'text',
    multiline = false,
    rows,
    name,
    required,
    maxlength,
    autocomplete,
    inputmode,
    placeholder,
    id: idProp,
    ...rest
  }: {
    label: string;
    value?: string;
    hint?: string;
    error?: string;
    type?: 'text' | 'search' | 'email' | 'number' | 'date' | 'time' | 'datetime-local';
    multiline?: boolean;
    rows?: number;
    name?: string;
    required?: boolean;
    maxlength?: number;
    autocomplete?: HTMLInputAttributes['autocomplete'];
    inputmode?: HTMLInputAttributes['inputmode'];
    placeholder?: string;
    id?: string;
  } & Omit<HTMLInputAttributes, 'value' | 'type' | 'id' | 'name'> = $props();

  const generatedId = $props.id();
  const id = $derived(idProp ?? generatedId);
  const describedBy = $derived(
    [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined,
  );
  const inputClasses =
    'block w-full min-h-target rounded-md border border-control-border bg-surface px-3 py-2 text-base text-ink';
</script>

<div class="flex flex-col gap-1">
  <label for={id} class="text-base font-semibold text-ink">{label}</label>
  {#if hint}<p id="{id}-hint" class="text-sm text-ink-muted">{hint}</p>{/if}
  {#if multiline}
    <textarea
      {id}
      {name}
      {required}
      {maxlength}
      {rows}
      {autocomplete}
      {inputmode}
      {placeholder}
      class={inputClasses}
      aria-describedby={describedBy}
      aria-invalid={error ? 'true' : undefined}
      bind:value></textarea>
  {:else}
    <input
      {id}
      {name}
      {type}
      {required}
      {maxlength}
      {autocomplete}
      {inputmode}
      {placeholder}
      class={inputClasses}
      aria-describedby={describedBy}
      aria-invalid={error ? 'true' : undefined}
      {...rest}
      bind:value
    />
  {/if}
  {#if error}<p id="{id}-error" class="text-sm text-danger">{error}</p>{/if}
</div>
