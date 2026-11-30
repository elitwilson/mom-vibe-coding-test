<script lang="ts">
  import type { Snippet } from 'svelte';
  import MenuButton from '../components/MenuButton.svelte';
  import type { MenuItem } from '../components/types';
  import type { Student } from '../domain/model';

  let {
    student,
    menuItems,
    directActions,
  }: { student: Student; menuItems: MenuItem[]; directActions?: Snippet<[Student]> } = $props();
</script>

{#if directActions}{@render directActions(student)}{/if}
<!-- An empty menu would fail accessibility checks and open nothing, so More appears only with items. -->
{#if menuItems.length > 0}
  <MenuButton text="More" label="More actions for {student.label}" items={menuItems} />
{/if}
