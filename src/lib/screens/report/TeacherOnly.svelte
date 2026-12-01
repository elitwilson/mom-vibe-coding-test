<script lang="ts">
  import type { Snippet } from 'svelte';
  import { TEACHER_ONLY_LABEL } from './report-text';

  let { children }: { children: Snippet } = $props();
</script>

<div
  data-teacher-only
  class="flex flex-col gap-2 rounded-lg border-2 border-dashed border-info bg-info-soft p-4"
>
  <p class="text-sm font-semibold text-ink">{TEACHER_ONLY_LABEL}</p>
  {@render children()}
</div>
