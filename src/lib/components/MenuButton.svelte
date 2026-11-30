<script lang="ts">
  import { tick } from 'svelte';
  import Icon from './Icon.svelte';
  import { buttonClasses, iconButtonClasses } from './button-styles';
  import type { MenuItem } from './types';

  let { label, items, text }: { label: string; items: MenuItem[]; text?: string } = $props();

  const triggerId = $props.id();
  const menuId = `${triggerId}-menu`;

  let open = $state(false);
  let root: HTMLElement | undefined = $state();
  let trigger: HTMLButtonElement | undefined = $state();
  let menu: HTMLElement | undefined = $state();

  function menuItems(): HTMLElement[] {
    return menu ? Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]')) : [];
  }

  async function openMenu(focus: 'first' | 'last' | 'none') {
    open = true;
    await tick();
    if (focus === 'none') return;
    const all = menuItems();
    all[focus === 'first' ? 0 : all.length - 1]?.focus();
  }

  function closeToTrigger() {
    open = false;
    trigger?.focus();
  }

  function choose(item: MenuItem) {
    closeToTrigger();
    item.onselect();
  }

  function moveFocus(delta: number | 'first' | 'last') {
    const all = menuItems();
    if (all.length === 0) return;
    const current = all.indexOf(document.activeElement as HTMLElement);
    let next: number;
    if (delta === 'first') next = 0;
    else if (delta === 'last') next = all.length - 1;
    else next = (current + delta + all.length) % all.length;
    all[next].focus();
  }

  function onTriggerKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
      e.preventDefault();
      openMenu('first');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      openMenu('last');
    }
  }

  function onMenuKeydown(e: KeyboardEvent, item: MenuItem) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        moveFocus(1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        moveFocus(-1);
        break;
      case 'Home':
        e.preventDefault();
        moveFocus('first');
        break;
      case 'End':
        e.preventDefault();
        moveFocus('last');
        break;
      case 'Escape':
        e.preventDefault();
        closeToTrigger();
        break;
      case 'Tab':
        closeToTrigger();
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        choose(item);
        break;
    }
  }

  function onWindowClick(e: MouseEvent) {
    if (open && root && !root.contains(e.target as Node)) open = false;
  }
</script>

<svelte:window onclick={onWindowClick} />

<span class="relative inline-block" bind:this={root}>
  <button
    bind:this={trigger}
    id={triggerId}
    type="button"
    class={text ? buttonClasses('secondary') : iconButtonClasses}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls={menuId}
    aria-label={text ? undefined : label}
    title={text ? undefined : label}
    onclick={() => (open ? (open = false) : openMenu('none'))}
    onkeydown={onTriggerKeydown}
  >
    {#if text}{text}{:else}<Icon name="more" />{/if}
  </button>
  {#if open}
    <ul
      bind:this={menu}
      id={menuId}
      role="menu"
      aria-labelledby={triggerId}
      class="absolute right-0 top-full z-10 mt-1 min-w-40 rounded-md bg-surface py-1 shadow-overlay"
    >
      {#each items as item (item.label)}
        <li role="none">
          <button
            type="button"
            role="menuitem"
            tabindex="-1"
            class="flex min-h-target w-full items-center px-4 text-left text-base hover:bg-surface-muted {item.tone ===
            'danger'
              ? 'text-danger'
              : 'text-ink'}"
            onclick={() => choose(item)}
            onkeydown={(e) => onMenuKeydown(e, item)}
          >
            {item.label}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</span>
