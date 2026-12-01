<script lang="ts">
  import { NEXT_WEEK_TITLE } from './report-text';
  import TeacherOnly from './TeacherOnly.svelte';

  let { suggestion }: { suggestion: string } = $props();

  const headingId = $props.id();
</script>

<TeacherOnly>
  <section aria-labelledby={headingId} class="flex flex-col gap-3">
    <h2 id={headingId} class="text-xl font-semibold">{NEXT_WEEK_TITLE}</h2>
    <p class="text-base text-ink">{suggestion}</p>
  </section>
</TeacherOnly>
