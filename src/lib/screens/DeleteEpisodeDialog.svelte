<script lang="ts">
  import Button from '../components/Button.svelte';
  import Dialog from '../components/Dialog.svelte';
  import { DELETE_EPISODE_REFUSED, episodeSummary } from '../domain/episode-text';
  import type { Episode, Student } from '../domain/model';
  import type { StudentLog } from '../domain/student-log';

  let {
    open = $bindable(),
    log,
    student,
    episode,
    ondeleted,
    onmissing,
  }: {
    open: boolean;
    log: StudentLog;
    student: Student;
    episode: Episode;
    ondeleted: () => void;
    onmissing: () => void;
  } = $props();

  let message = $state('');

  // Each opening starts with an empty status line.
  $effect(() => {
    if (open) message = '';
  });

  // Synchronous end to end, so a caller that navigates in ondeleted does so before any re-render.
  function confirm(): void {
    const result = log.deleteEpisode(student.id, episode.id);
    if (result.outcome === 'refused') {
      if (result.reason === 'save-failed') {
        message = DELETE_EPISODE_REFUSED;
        return;
      }
      open = false;
      if (result.reason === 'episode-not-found') onmissing();
      return;
    }
    open = false;
    ondeleted();
  }
</script>

<Dialog bind:open title="Delete this episode?" closeLabel="Close">
  <p>{episodeSummary(episode)}</p>
  <p role="status">{message}</p>
  {#snippet actions()}
    <Button data-initial-focus onclick={() => (open = false)}>Cancel</Button>
    <Button variant="danger" onclick={confirm}>Delete episode</Button>
  {/snippet}
</Dialog>
