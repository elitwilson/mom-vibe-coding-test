<script lang="ts">
  import type { Snippet } from 'svelte';
  import Button from './Button.svelte';
  import type { BannerTone } from './types';

  type Props = { tone?: BannerTone; children: Snippet } & (
    | { ondismiss?: undefined; dismissLabel?: undefined }
    | { ondismiss: () => void; dismissLabel: string }
  );

  let { tone = 'info', children, ondismiss, dismissLabel }: Props = $props();

  const toneClasses: Record<BannerTone, string> = {
    info: 'bg-info-soft border-info',
    success: 'bg-primary-soft border-primary',
    error: 'bg-danger-soft border-danger',
  };
</script>

<div
  role={tone === 'error' ? 'alert' : 'status'}
  class="flex flex-wrap items-center justify-between gap-3 rounded-md border-l-4 p-4 text-ink {toneClasses[
    tone
  ]}"
>
  <div>{@render children()}</div>
  {#if ondismiss}
    <Button variant="secondary" onclick={() => ondismiss()}>{dismissLabel}</Button>
  {/if}
</div>
