<script lang="ts">
  import Button from '../components/Button.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import StorageStatus from '../components/StorageStatus.svelte';
  import TextField from '../components/TextField.svelte';
  import type { Student } from '../domain/model';
  import type { StudentLog } from '../domain/student-log';
  import {
    MAX_SKILL_LENGTH,
    SUGGESTED_SKILLS,
    checkSkills,
    skillFieldValues,
  } from '../domain/student-setup';
  import type { Router } from '../navigation/router';
  import { hrefFor } from '../navigation/routes';
  import type { Notices } from './notice.svelte';

  // router is part of the shared screen props; this screen navigates only through links.
  let {
    log,
    student,
    notices,
  }: { log: StudentLog; router: Router; student: Student; notices: Notices } = $props();

  // Fields are refilled only when a different student is shown, so a background update
  // (another window) never overwrites what the teacher is typing.
  // svelte-ignore state_referenced_locally
  let values = $state(skillFieldValues(student.skills));
  // svelte-ignore state_referenced_locally
  let shownId = student.id;
  $effect.pre(() => {
    if (student.id !== shownId) {
      shownId = student.id;
      values = skillFieldValues(student.skills);
    }
  });

  let message = $state('');

  function submit(e: SubmitEvent) {
    e.preventDefault();
    notices.clear();
    const check = checkSkills(values);
    if (!check.ok) {
      message =
        check.reason === 'none' ? 'Enter at least one skill.' : 'Give each skill a different name.';
      return;
    }
    const result = log.setSkills(student.id, check.skills);
    if (result.outcome === 'refused') return;
    message =
      result.outcome === 'saved'
        ? `Skill labels saved for ${student.label}.`
        : 'Skill labels updated for this session.';
    values = skillFieldValues(check.skills);
  }
</script>

<div class="flex flex-col gap-6">
  <PageHeader
    title="Skills for {student.label}"
    back={{
      href: hrefFor({ name: 'student', studentId: student.id }),
      label: `Back to ${student.label}`,
    }}
  />
  <StorageStatus {log} />
  <p>Enter one to four skills the student is working on. Leave unused fields blank.</p>
  <form onsubmit={submit} class="flex max-w-xl flex-col gap-4">
    {#each values.keys() as i (i)}
      <TextField
        label="Skill {i + 1}"
        bind:value={values[i]}
        maxlength={MAX_SKILL_LENGTH}
        autocomplete="off"
        list="suggested-skills"
      />
    {/each}
    <datalist id="suggested-skills">
      {#each SUGGESTED_SKILLS as skill (skill)}
        <option value={skill}></option>
      {/each}
    </datalist>
    <div>
      <Button variant="primary" type="submit">Save skill labels</Button>
    </div>
    <p role="status">{message}</p>
  </form>
</div>
