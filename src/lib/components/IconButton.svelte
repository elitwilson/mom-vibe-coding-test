<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Icon from './Icon.svelte';
  import { iconButtonClasses } from './button-styles';
  import type { IconName } from './types';

  let {
    label,
    icon,
    onclick,
    disabled,
    ...rest
  }: {
    label: string;
    icon: IconName;
    onclick?: (e: MouseEvent) => void;
    disabled?: boolean;
  } & Omit<HTMLButtonAttributes, 'onclick' | 'disabled' | 'children'> = $props();
</script>

<button
  type="button"
  class={iconButtonClasses}
  aria-label={label}
  title={label}
  {disabled}
  {onclick}
  {...rest}
>
  <Icon name={icon} />
</button>
