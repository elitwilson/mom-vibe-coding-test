<script lang="ts">
  type Props = {
    /** Accessible name of the table and of its scroll region. */
    caption: string;
    headers: readonly string[];
    rows: readonly (readonly (string | number)[])[];
  };

  let { caption, headers, rows }: Props = $props();
</script>

<!-- The region must be focusable so a keyboard user can scroll a wide table (axe: scrollable-region-focusable). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  role="region"
  aria-label={caption}
  tabindex="0"
  class="max-w-full overflow-x-auto rounded-lg border border-border"
>
  <table class="w-full border-collapse bg-surface text-left text-base">
    <caption class="sr-only">{caption}</caption>
    <thead class="bg-surface-muted text-sm text-ink-muted">
      <tr>
        {#each headers as header, i (i)}
          <th scope="col" class="px-4 py-3 font-semibold">{header}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each rows as row, r (r)}
        <tr class="border-t border-border">
          {#each row as cell, c (c)}
            <td class="px-4 py-3">{cell}</td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
