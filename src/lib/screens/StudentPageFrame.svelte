<script lang="ts">
  import type { Snippet } from 'svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import type { Student } from '../domain/model';

  // Each area renders only when its snippet is supplied, so an unfilled area leaves no empty
  // heading or container behind. Screens fill them from StudentScreen.svelte.
  let {
    student,
    primaryAction,
    links,
    management,
    children,
  }: {
    student: Student;
    primaryAction?: Snippet;
    links?: Snippet;
    management?: Snippet;
    children?: Snippet;
  } = $props();
</script>

<div class="flex flex-col gap-6">
  <PageHeader title={student.label} back={{ href: '#/', label: 'Back to students' }} />
  {#if primaryAction}<div>{@render primaryAction()}</div>{/if}
  {#if links}<div>{@render links()}</div>{/if}
  {#if management}<div>{@render management()}</div>{/if}
  {#if children}<div>{@render children()}</div>{/if}
</div>
