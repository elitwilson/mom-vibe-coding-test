<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { LogStatusSource, StorageMode } from '../domain/student-log';

  let { log }: { log: LogStatusSource } = $props();

  const MESSAGES: Record<StorageMode, string> = {
    saving: 'Entries are stored in this browser. Reopen the same file to see them.',
    'session-only':
      'This browser could not save entries on this device. Download each log before closing.',
  };

  let mode = $state<StorageMode>('saving');

  // Subscribed during initialization so the immediate call sets the mode before first render.
  // svelte-ignore state_referenced_locally
  const unsubscribe = log.subscribe((snapshot) => {
    mode = snapshot.mode;
  });
  onDestroy(unsubscribe);
</script>

<p role="status">{MESSAGES[mode]}</p>
