<script lang="ts" module>
  export interface ChoiceOption<T extends string> {
    value: T;
    label: string;
  }

  // The radio or checkbox covers its whole tile, so the full tile is the touch target. The outline
  // is an inset ring rather than a border so it does not shrink the input below 44px.
  export const TILE_CLASSES =
    'relative flex min-h-target min-w-0 items-center justify-center rounded-md inset-ring-1 inset-ring-control-border bg-surface px-3 py-2 text-center break-words has-checked:inset-ring-2 has-checked:inset-ring-primary has-checked:bg-primary-soft has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus';
  export const TILE_INPUT_CLASSES =
    'absolute inset-0 size-full cursor-pointer appearance-none opacity-0';
</script>

<script lang="ts" generics="T extends string">
  let {
    legend,
    name,
    options,
    apartOptions,
    columns = 2,
    selected,
    onchoose,
    onadvance,
  }: {
    legend: string;
    name: string;
    options: readonly ChoiceOption<T>[];
    apartOptions?: readonly ChoiceOption<T>[];
    columns?: 2 | 3;
    selected: T | null;
    onchoose: (value: T) => void;
    onadvance?: () => void;
  } = $props();

  const GRID: Record<2 | 3, string> = { 2: 'grid-cols-2', 3: 'grid-cols-3' };

  // Browsers fire click for an arrow-key selection too; the flag tells that click from a tap.
  let arrowMove = false;

  function onkeydown(e: KeyboardEvent): void {
    arrowMove = e.key.startsWith('Arrow');
    if (e.key === 'Enter') {
      e.preventDefault();
      if (selected !== null) onadvance?.();
    }
  }

  // Selection is handled on click, not change: a browser fires click before change, and an advance
  // that re-renders in between would drop the change.
  function onclick(value: T): void {
    if (selected !== value) onchoose(value);
    const fromArrow = arrowMove;
    arrowMove = false;
    if (!fromArrow) onadvance?.();
  }
</script>

{#snippet tile(option: ChoiceOption<T>)}
  <label class={TILE_CLASSES}>
    <input
      type="radio"
      class={TILE_INPUT_CLASSES}
      {name}
      value={option.value}
      checked={selected === option.value}
      onclick={() => onclick(option.value)}
    />
    {option.label}
  </label>
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (keydown bubbles up from the radios) -->
<fieldset tabindex="-1" class="flex min-w-0 flex-col gap-2" {onkeydown}>
  <legend class="mb-2 text-lg font-semibold">{legend}</legend>
  <div class="grid gap-2 md:grid-cols-1 {GRID[columns]}">
    {#each options as option (option.value)}{@render tile(option)}{/each}
  </div>
  {#if apartOptions && apartOptions.length > 0}
    <div class="mt-2 grid gap-2 border-t border-border pt-4">
      {#each apartOptions as option (option.value)}{@render tile(option)}{/each}
    </div>
  {/if}
</fieldset>
