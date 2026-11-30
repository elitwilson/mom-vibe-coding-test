<script lang="ts">
  import Button from '../components/Button.svelte';
  import Dialog from '../components/Dialog.svelte';

  let {
    open = $bindable(),
    onanswer,
  }: {
    open: boolean;
    onanswer: (leave: boolean) => void;
  } = $props();

  let choseDiscard = false;

  // Every close path other than Discard (Keep, Escape, native cancel) answers "stay".
  function handleClose(): void {
    const leave = choseDiscard;
    choseDiscard = false;
    onanswer(leave);
  }

  function discard(): void {
    choseDiscard = true;
    open = false;
  }
</script>

<Dialog bind:open title="Leave without saving?" onclose={handleClose}>
  <p>This episode hasn't been saved. If you leave now, it will be lost.</p>
  {#snippet actions()}
    <Button data-initial-focus type="button" onclick={() => (open = false)}>Keep recording</Button>
    <Button variant="danger" type="button" onclick={discard}>Discard episode</Button>
  {/snippet}
</Dialog>
