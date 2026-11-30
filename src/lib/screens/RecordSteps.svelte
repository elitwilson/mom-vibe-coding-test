<script lang="ts" module>
  export type RecordStep = 0 | 1 | 2;
</script>

<script lang="ts">
  let {
    current,
    answers,
    ongoto,
  }: {
    current: RecordStep;
    answers: readonly [string | null, string | null, string | null];
    ongoto: (step: RecordStep) => void;
  } = $props();

  const NAMES = ['Setting', 'Just before', 'Outcome'] as const;
  const STEPS: readonly RecordStep[] = [0, 1, 2];

  const reachable = (step: RecordStep): boolean => answers.slice(0, step).every((a) => a !== null);
</script>

<ol class="grid grid-cols-3 gap-2 text-sm">
  {#each STEPS as step (step)}
    {@const body = step !== current && reachable(step)}
    <li aria-current={step === current ? 'step' : undefined} class="min-w-0 break-words">
      {#if body}
        <button
          type="button"
          class="flex min-h-target w-full flex-col items-start justify-center rounded-md border border-control-border bg-surface px-2 py-1 text-left text-primary underline"
          onclick={() => ongoto(step)}
        >
          <span class="font-semibold">{NAMES[step]}</span>
          {#if answers[step] !== null}<span class="text-ink no-underline">
              {answers[step]}
            </span>{/if}
        </button>
      {:else}
        <div
          class="flex min-h-target flex-col justify-center px-2 py-1 {step === current
            ? 'rounded-md border-2 border-primary bg-primary-soft'
            : 'text-ink-muted'}"
        >
          <span class="font-semibold">{NAMES[step]}</span>
          {#if answers[step] !== null}<span>{answers[step]}</span>{/if}
        </div>
      {/if}
    </li>
  {/each}
</ol>
