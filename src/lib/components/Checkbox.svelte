<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import Icon from './Icon.svelte';

  let {
    label,
    checked = $bindable(false),
    ...rest
  }: { label: string; checked?: boolean } & Omit<
    HTMLInputAttributes,
    'type' | 'checked'
  > = $props();
</script>

<!-- The input is transparent and fills the label, so the whole row is the 44px touch target. -->
<label
  class="group relative inline-flex min-h-target cursor-pointer items-center gap-3 rounded-md px-2 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
>
  <input
    type="checkbox"
    class="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
    {...rest}
    bind:checked
  />
  <span
    aria-hidden="true"
    class="flex size-5 shrink-0 items-center justify-center rounded-sm border-2 border-control-border bg-surface text-on-primary group-has-checked:border-primary group-has-checked:bg-primary"
  >
    <Icon name="check" class="hidden size-4 group-has-checked:block" />
  </span>
  <span class="text-base text-ink">{label}</span>
</label>
