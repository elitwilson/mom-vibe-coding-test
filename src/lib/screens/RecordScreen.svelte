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
    draftToEpisode,
    isDraftComplete,
    newDraft,
    setHit,
    setTime,
    type Clock,
    type EpisodeDraft,
  } from '../domain/episode-draft';
  import { episodeResultMessage, outcomeText } from '../domain/episode-text';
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
  import RecordChoiceGroup, { type ChoiceOption } from './RecordChoiceGroup.svelte';
  import RecordOutcome from './RecordOutcome.svelte';
  import RecordSteps, { type RecordStep } from './RecordSteps.svelte';
  import RecordTimeLine from './RecordTimeLine.svelte';

  // router and notices are shared screen props; later work registers a leave guard through
  // router and shows notices from an edit save.
  let {
    log,
    student,
    now = () => new Date(),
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

  let draft = $state<EpisodeDraft>(newDraft());
  let timeEditing = $state(false);
  let status = $state('');
  let showDone = $state(false);
  let form: HTMLFormElement | undefined = $state();

  const skillChoices = $derived(student.skills);

  // On a phone one question shows at a time; the step is kept on a computer but ignored there.
  const wide = new MediaQuery(WIDE_QUERY);
  let step = $state<RecordStep>(0);

  const answers = $derived<[string | null, string | null, string | null]>([
    draft.setting === null ? null : SETTING_LABELS[draft.setting],
    draft.justBefore === null ? null : JUST_BEFORE_LABELS[draft.justBefore],
    draft.hit || draft.skill !== '' ? outcomeText(draft) : null,
  ]);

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
    const episode = draftToEpisode(draft);
    const result = log.addEpisode(student.id, episode);
    if (result.outcome === 'refused') return;
    status = episodeResultMessage('new', result.outcome, student.label, episode);
    showDone = true;
    void resetForm();
  }

  function clear(): void {
    status = '';
    showDone = false;
    void resetForm();
  }
</script>

<div class="flex flex-col gap-6">
  <PageHeader
    title="Record an episode for {student.label}"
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
              Save episode
            </Button>
            <Button onclick={clear}>Clear episode</Button>
          </div>
        </div>
      {/if}
    </div>
  </form>
  <StorageStatus {log} />
</div>
