<script lang="ts">
  import type { Snippet } from 'svelte';
  import IconButton from './IconButton.svelte';

  let {
    open = $bindable(),
    title,
    children,
    actions,
    closeLabel,
    onclose,
  }: {
    open: boolean;
    title: string;
    children: Snippet;
    actions?: Snippet;
    closeLabel?: string;
    onclose?: () => void;
  } = $props();

  const titleId = $props.id();
  const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  let dialog: HTMLDialogElement | undefined = $state();
  let opener: Element | null = null;

  function focusables(): HTMLElement[] {
    return dialog ? Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];
  }

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) {
      opener = document.activeElement;
      dialog.showModal();
      const target =
        dialog.querySelector<HTMLElement>('[data-initial-focus]') ?? focusables()[0] ?? dialog;
      target.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  });

  function handleClose() {
    open = false;
    if (opener?.isConnected && opener instanceof HTMLElement) opener.focus();
    opener = null;
    onclose?.();
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      dialog?.close();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = focusables();
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
</script>

<dialog
  bind:this={dialog}
  aria-labelledby={titleId}
  tabindex="-1"
  class="m-auto w-full max-w-lg rounded-lg bg-surface p-6 text-ink shadow-overlay backdrop:bg-ink/40"
  onkeydown={handleKeydown}
  oncancel={(e) => {
    e.preventDefault();
    dialog?.close();
  }}
  onclose={handleClose}
>
  <div class="flex items-start justify-between gap-3">
    <h2 id={titleId} class="text-xl font-semibold">{title}</h2>
    {#if closeLabel}
      <IconButton label={closeLabel} icon="close" onclick={() => dialog?.close()} />
    {/if}
  </div>
  <div class="mt-4">{@render children()}</div>
  {#if actions}
    <div class="mt-6 flex flex-col gap-2 md:flex-row md:justify-end">{@render actions()}</div>
  {/if}
</dialog>
