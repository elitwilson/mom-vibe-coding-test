<script lang="ts">
  import Button from '../components/Button.svelte';
  import PageHeader from '../components/PageHeader.svelte';
  import StorageStatus from '../components/StorageStatus.svelte';
  import TextField from '../components/TextField.svelte';
  import type { Student } from '../domain/model';
  import {
    MAX_EPISODE_DESCRIPTION_LENGTH,
    MAX_SHEET_SETTING_LENGTH,
    episodeDescriptionOrDefault,
  } from '../domain/staff-sheet';
  import type { StudentLog } from '../domain/student-log';
  import type { Router } from '../navigation/router';
  import { hrefFor } from '../navigation/routes';
  import type { Notices } from './notice.svelte';
  import StaffSheet from './StaffSheet.svelte';

  // router is part of the shared screen props; this screen navigates only through links.
  let {
    log,
    student,
    notices,
  }: { log: StudentLog; router: Router; student: Student; notices: Notices } = $props();

  // The editor is refilled only when a different student is shown, so a background update
  // (another window) never overwrites what the teacher is typing.
  // svelte-ignore state_referenced_locally
  let description = $state(student.episodeDescription);
  // svelte-ignore state_referenced_locally
  let shownId = student.id;
  $effect.pre(() => {
    if (student.id !== shownId) {
      shownId = student.id;
      description = student.episodeDescription;
    }
  });

  // Typed for this sheet only; never saved.
  let setting = $state('');
  let status = $state('');
  let previewOpen = $state(false);
  const previewId = $props.id();

  function print() {
    try {
      window.print();
    } catch {
      status = 'Printing is unavailable in this browser.';
    }
  }

  function save(e: SubmitEvent) {
    e.preventDefault();
    notices.clear();
    const result = log.setEpisodeDescription(student.id, description);
    if (result.outcome === 'refused') return;
    status =
      result.outcome === 'saved'
        ? `Episode description saved for ${student.label}.`
        : 'Description updated for this session.';
    description = episodeDescriptionOrDefault(description);
  }
</script>

<div class="flex flex-col gap-6">
  <PageHeader
    title="Staff recording sheet for {student.label}"
    back={{
      href: hrefFor({ name: 'student', studentId: student.id }),
      label: `Back to ${student.label}`,
    }}
  />
  <div class="flex flex-col gap-6" data-staff-sheet-layout>
    <div class="flex max-w-xl flex-col gap-6">
      <form onsubmit={save} class="flex flex-col gap-4">
        <TextField
          multiline
          rows={6}
          label="What counts as one episode?"
          maxlength={MAX_EPISODE_DESCRIPTION_LENGTH}
          bind:value={description}
        />
        <div><Button type="submit">Save episode description</Button></div>
      </form>
      <!-- Outside the form so Enter here never submits the description. -->
      <TextField
        label="Setting or activity for this sheet (optional)"
        maxlength={MAX_SHEET_SETTING_LENGTH}
        placeholder="Recess, lunch, art…"
        autocomplete="off"
        bind:value={setting}
      />
      <div class="flex flex-wrap gap-2">
        <Button variant="primary" onclick={print}>Print staff sheet</Button>
        <div class="md:hidden">
          <Button
            aria-expanded={previewOpen}
            aria-controls={previewId}
            onclick={() => (previewOpen = !previewOpen)}
          >
            {previewOpen ? 'Hide preview' : 'Show preview'}
          </Button>
        </div>
      </div>
      <p role="status">{status}</p>
    </div>
    <!-- Focusable so a keyboard user can pan the letter-wide page on a phone (scrollable-region-focusable). -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      id={previewId}
      role="region"
      aria-label="Staff sheet preview"
      tabindex="0"
      class="overflow-x-auto {previewOpen ? '' : 'max-md:hidden'}"
    >
      <StaffSheet {student} {description} {setting} />
    </div>
  </div>
  <StorageStatus {log} />
</div>
