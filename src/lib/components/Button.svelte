<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import Icon from './Icon.svelte';
  import { buttonClasses } from './button-styles';
  import type { ButtonVariant, IconName } from './types';

  let {
    variant = 'secondary',
    type = 'button',
    href,
    disabled,
    icon,
    onclick,
    children,
    ...rest
  }: {
    variant?: ButtonVariant;
    type?: 'button' | 'submit';
    href?: string;
    disabled?: boolean;
    icon?: IconName;
    onclick?: (e: MouseEvent) => void;
    children: Snippet;
  } & Omit<HTMLAttributes<HTMLElement>, 'onclick' | 'children'> = $props();
</script>

{#if href !== undefined}
  <a {href} class={buttonClasses(variant)} {onclick} {...rest}>
    {#if icon}<Icon name={icon} />{/if}
    {@render children()}
  </a>
{:else}
  <button {type} {disabled} class={buttonClasses(variant)} {onclick} {...rest}>
    {#if icon}<Icon name={icon} />{/if}
    {@render children()}
  </button>
{/if}
