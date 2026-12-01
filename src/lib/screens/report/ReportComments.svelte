<script lang="ts">
  import { COMMENTS_TITLE } from './report-text';

  type Props = { comments: string };

  let { comments }: Props = $props();

  const headingId = $props.id();
  const text = $derived(comments.trim());
</script>

<section
  data-report-comments
  aria-labelledby={headingId}
  class="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-4"
>
  <h2 id={headingId} class="text-lg font-semibold">{COMMENTS_TITLE}</h2>
  {#if text}
    <p data-comment-text class="whitespace-pre-wrap wrap-anywhere">{text}</p>
  {:else}
    {#each [0, 1, 2] as n (n)}
      <div data-comment-line aria-hidden="true" class="h-7 border-b border-control-border"></div>
    {/each}
  {/if}
</section>
