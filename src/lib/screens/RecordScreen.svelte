<script lang="ts">
  import { tick } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import Button from '../components/Button.svelte';
  import { WIDE_QUERY } from '../components/media';
  import PageHeader from '../components/PageHeader.svelte';
  import StorageStatus from '../components/StorageStatus.svelte';
  import {
    chooseJustBefore,
    chooseSetting,
    chooseSkill,
    draftFromEpisode,
    draftToEpisode,
    hasUnsavedChanges,
    isDraftComplete,
    newDraft,
    setHit,
    setTime,
    type Clock,
    type EpisodeDraft,
  } from '../domain/episode-draft';
  import {
    EPISODE_DELETED_MESSAGE,
    EPISODE_NOT_FOUND_MESSAGE,
    episodeResultMessage,
    outcomeText,
  } from '../domain/episode-text';
  import {
    JUST_BEFORE_CODES,
    JUST_BEFORE_LABELS,
    SETTING_CODES,
    SETTING_LABELS,
    type Episode,
    type JustBeforeCode,
    type SettingCode,
    type Student,
  } from '../domain/model';
  import type { StudentLog } from '../domain/student-log';
  import type { Router } from '../navigation/router';
  import { hrefFor } from '../navigation/routes';
  import type { Notices } from './notice.svelte';
  import DeleteEpisodeDialog from './DeleteEpisodeDialog.svelte';
  import UnsavedEpisodeDialog from './UnsavedEpisodeDialog.svelte';
  import RecordChoiceGroup, { type ChoiceOption } from './RecordChoiceGroup.svelte';
  import RecordOutcome from './RecordOutcome.svelte';
  import RecordSteps, { type RecordStep } from './RecordSteps.svelte';
  import RecordTimeLine from './RecordTimeLine.svelte';

  // `episode` is read once: its presence is edit mode, and App keys the screen on the episode id.
  let {
    log,
    router,
    student,
    notices,
    now = () => new Date(),
    episode,
  }: {
    log: StudentLog;
    router: Router;
    student: Student;
    notices: Notices;
    now?: Clock;
    episode?: Episode;
  } = $props();

  const settingOptions: ChoiceOption<SettingCode>[] = SETTING_CODES.map((value) => ({
    value,
    label: SETTING_LABELS[value],
  }));
  const peerOptions: ChoiceOption<JustBeforeCode>[] = JUST_BEFORE_CODES.filter(
    (c) => c !== 'D',
  ).map((value) => ({ value, label: JUST_BEFORE_LABELS[value] }));
  const adultOptions: ChoiceOption<JustBeforeCode>[] = [
    { value: 'D', label: JUST_BEFORE_LABELS.D },
  ];

  /* svelte-ignore state_referenced_locally */
  let draft = $state<EpisodeDraft>(episode ? draftFromEpisode(episode) : newDraft());
  /* svelte-ignore state_referenced_locally */
  let timeEditing = $state(episode !== undefined);
  let status = $state('');
  let showDone = $state(false);
  let deleteOpen = $state(false);
  let leaveDialogOpen = $state(false);
  let answerLeave: ((leave: boolean) => void) | null = null;
  let form: HTMLFormElement | undefined = $state();

  // Derived from the saved episode, not the draft, so a recorded skill that has left the student's
  // list stays pickable after the teacher chooses another one.
  const skillChoices = $derived(
    episode && episode.skill !== '' && !student.skills.includes(episode.skill)
      ? [...student.skills, episode.skill]
      : student.skills,
  );

  // On a phone one question shows at a time; the step is kept on a computer but ignored there.
  const wide = new MediaQuery(WIDE_QUERY);
  /* svelte-ignore state_referenced_locally */
  let step = $state<RecordStep>(episode ? 2 : 0);

  const answers = $derived<[string | null, string | null, string | null]>([
    draft.setting === null ? null : SETTING_LABELS[draft.setting],
    draft.justBefore === null ? null : JUST_BEFORE_LABELS[draft.justBefore],
    draft.hit || draft.skill !== '' ? outcomeText(draft) : null,
  ]);

  const unsaved = $derived(hasUnsavedChanges(draft));

  function settleLeave(leave: boolean): void {
    const resolve = answerLeave;
    answerLeave = null;
    resolve?.(leave);
  }

  // Registered only while the draft is unsaved. Ending paths either reset the draft (tearing this
  // down) or use router.replace, which skips guards. Cleanup settles a pending answer so the
  // router is never left waiting on a screen that no longer exists.
  $effect(() => {
    if (!unsaved) return;
    const unregister = router.registerLeaveGuard(
      () =>
        new Promise<boolean>((resolve) => {
          answerLeave = resolve;
          leaveDialogOpen = true;
        }),
    );
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      unregister();
      window.removeEventListener('beforeunload', onBeforeUnload);
      settleLeave(false);
    };
  });

  async function goTo(next: RecordStep): Promise<void> {
    step = next;
    await tick();
    form?.querySelector<HTMLElement>('fieldset')?.focus({ preventScroll: true });
  }

  function advanceFrom(from: RecordStep): void {
    if (!wide.current && from < 2) void goTo((from + 1) as RecordStep);
  }

  /** The one path that ends a draft: Save and Clear episode both call it. It never touches status. */
  async function resetForm(): Promise<void> {
    draft = newDraft();
    step = 0;
    timeEditing = false;
    await tick();
    form?.querySelector<HTMLElement>('fieldset')?.focus({ preventScroll: true });
  }

  // The first stamp starts a new episode, so the previous episode's result goes away.
  function afterStamp(before: EpisodeDraft, after: EpisodeDraft): void {
    draft = after;
    if (before.localDateTime === null && after.localDateTime !== null) {
      status = '';
      showDone = false;
    }
  }

  function save(e: SubmitEvent): void {
    e.preventDefault();
    if (!isDraftComplete(draft)) return;
    const recorded = draftToEpisode(draft);
    if (episode) {
      const result = log.updateEpisode(student.id, recorded);
      if (result.outcome === 'refused') {
        if (result.reason === 'episode-not-found') status = EPISODE_NOT_FOUND_MESSAGE;
        return;
      }
      notices.show(episodeResultMessage('edit', result.outcome, student.label, recorded));
      leave();
      return;
    }
    const result = log.addEpisode(student.id, recorded);
    if (result.outcome === 'refused') return;
    status = episodeResultMessage('new', result.outcome, student.label, recorded);
    showDone = true;
    void resetForm();
  }

  // replace, not navigate: ending a draft must not trip a leave guard or leave this screen in history.
  function leave(): void {
    router.replace({ name: 'student', studentId: student.id });
  }

  function clear(): void {
    status = '';
    showDone = false;
    void resetForm();
  }
</script>

<div class="flex flex-col gap-6">
  <PageHeader
    title={episode ? `Edit episode for ${student.label}` : `Record an episode for ${student.label}`}
    back={{
      href: hrefFor({ name: 'student', studentId: student.id }),
      label: `Back to ${student.label}`,
    }}
  />
  <p role="status">{status}</p>
  {#if showDone}
    <div>
      <Button href={hrefFor({ name: 'student', studentId: student.id })}>Done recording</Button>
    </div>
  {/if}
  {#if !wide.current}
    <RecordSteps current={step} {answers} ongoto={(next) => void goTo(next)} />
  {/if}
  <form bind:this={form} onsubmit={save}>
    <div class="grid gap-6 md:grid-cols-3 md:items-start">
      {#if wide.current || step === 0}
        <RecordChoiceGroup
          legend="What was happening?"
          name="setting"
          options={settingOptions}
          columns={3}
          selected={draft.setting}
          onchoose={(v) => afterStamp(draft, chooseSetting(draft, v, now))}
          onadvance={() => advanceFrom(0)}
        />
      {/if}
      {#if wide.current || step === 1}
        <RecordChoiceGroup
          legend="What happened just before?"
          name="just-before"
          options={peerOptions}
          apartOptions={adultOptions}
          selected={draft.justBefore}
          onchoose={(v) => afterStamp(draft, chooseJustBefore(draft, v, now))}
          onadvance={() => advanceFrom(1)}
        />
      {/if}
      {#if wide.current || step === 2}
        <div class="flex min-w-0 flex-col gap-6">
          <RecordOutcome
            hit={draft.hit}
            skill={draft.skill}
            {skillChoices}
            onhit={(hit) => (draft = setHit(draft, hit))}
            onskill={(skill) => (draft = chooseSkill(draft, skill))}
          />
          <RecordTimeLine
            localDateTime={draft.localDateTime}
            bind:editing={timeEditing}
            onchange={(value) => (draft = setTime(draft, value))}
          />
          <div class="flex flex-col gap-2">
            <Button type="submit" variant="primary" disabled={!isDraftComplete(draft)}>
              {episode ? 'Save changes' : 'Save episode'}
            </Button>
            {#if episode}
              <Button onclick={leave}>Cancel edit</Button>
            {:else}
              <Button onclick={clear}>Clear episode</Button>
            {/if}
          </div>
        </div>
      {/if}
    </div>
  </form>
  {#if episode}
    <div>
      <Button
        variant="danger-secondary"
        icon="trash"
        type="button"
        onclick={() => (deleteOpen = true)}
      >
        Delete episode
      </Button>
    </div>
    <DeleteEpisodeDialog
      bind:open={deleteOpen}
      {log}
      {student}
      {episode}
      ondeleted={() => {
        notices.show(EPISODE_DELETED_MESSAGE);
        leave();
      }}
      onmissing={() => (status = EPISODE_NOT_FOUND_MESSAGE)}
    />
  {/if}
  <UnsavedEpisodeDialog bind:open={leaveDialogOpen} onanswer={settleLeave} />
  <StorageStatus {log} />
</div>
