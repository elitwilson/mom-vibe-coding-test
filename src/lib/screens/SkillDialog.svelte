<script lang="ts">
  import Button from '../components/Button.svelte';
  import Dialog from '../components/Dialog.svelte';

  let {
    open = $bindable(),
    choices,
    selected,
    onchoose,
  }: {
    open: boolean;
    choices: readonly string[];
    selected: string;
    onchoose: (skill: string) => void;
  } = $props();

  function choose(skill: string): void {
    onchoose(skill);
    open = false;
  }
</script>

<Dialog bind:open title="Which skill did the student use?">
  <div class="flex flex-col gap-2">
    {#each choices as skill (skill)}
      <Button
        variant={skill === selected ? 'primary' : 'secondary'}
        aria-pressed={skill === selected}
        onclick={() => choose(skill)}
      >
        {skill}
      </Button>
    {/each}
  </div>
  {#snippet actions()}
    <Button onclick={() => (open = false)}>Cancel</Button>
    {#if selected !== ''}
      <Button onclick={() => choose('')}>Clear skill</Button>
    {/if}
  {/snippet}
</Dialog>
