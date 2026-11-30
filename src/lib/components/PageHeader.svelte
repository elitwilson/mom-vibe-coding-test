<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let {
    title,
    back,
    actions,
  }: { title: string; back?: { href: string; label: string }; actions?: Snippet } = $props();
</script>

<header class="flex flex-col gap-2">
  {#if back}
    <a
      href={back.href}
      class="inline-flex min-h-target items-center gap-2 self-start text-base text-primary underline"
    >
      <Icon name="back" />
      {back.label}
    </a>
  {/if}
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h1 class="text-2xl font-semibold">{title}</h1>
    {#if actions}
      <div class="flex flex-wrap items-center gap-2">{@render actions()}</div>
    {/if}
  </div>
</header>
