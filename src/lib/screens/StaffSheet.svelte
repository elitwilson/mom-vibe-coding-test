<script lang="ts">
  import {
    JUST_BEFORE_CODES,
    JUST_BEFORE_LABELS,
    SETTING_CODES,
    SETTING_LABELS,
    type Student,
  } from '../domain/model';
  import { episodeDescriptionOrDefault, staffSheetHeaderLine } from '../domain/staff-sheet';

  let {
    student,
    description,
    setting,
  }: { student: Student; description: string; setting: string } = $props();

  const shownDescription = $derived(episodeDescriptionOrDefault(description));
  const headerLine = $derived(staffSheetHeaderLine(student.label, setting));
  const boxes = [1, 2, 3, 4, 5];
  const settingLabels = SETTING_CODES.map((c) => SETTING_LABELS[c]);
  const justBeforeLabels = JUST_BEFORE_CODES.map((c) => JUST_BEFORE_LABELS[c]);
  const sheetId = $props.id();
</script>

<div class="staff-sheet" data-print-root>
  <h2 class="title">Safe Hands Log · Staff recording sheet</h2>
  <p class="header-line">{headerLine}</p>
  <p class="question"><strong>What counts as one episode?</strong></p>
  <p class="description">{shownDescription}</p>
  <p class="note">
    Watch for successful skill use even when no hitting occurs. Check Hit and one skill if both
    happened. For notes, use the back and write the episode number beside each note.
  </p>
  {#each boxes as n (n)}
    <div class="box" role="group" aria-labelledby="{sheetId}-ep-{n}">
      <div class="box-head">
        <strong id="{sheetId}-ep-{n}">Episode {n}</strong>
        <span>Time ____________</span>
        <span>Staff initials ______</span>
      </div>
      <div class="columns">
        <div class="column setting">
          <h3>What was happening?<span class="hint">Check one</span></h3>
          <ul class="choices setting-choices">
            {#each settingLabels as label (label)}
              <li><span aria-hidden="true" class="square"></span><span>{label}</span></li>
            {/each}
          </ul>
        </div>
        <div class="column before">
          <h3>What happened just before?<span class="hint">Check one</span></h3>
          <ul class="choices">
            {#each justBeforeLabels as label (label)}
              <li><span aria-hidden="true" class="square"></span><span>{label}</span></li>
            {/each}
          </ul>
        </div>
        <div class="column outcome">
          <h3>What did the student do?</h3>
          <ul class="choices">
            <li><span aria-hidden="true" class="square"></span><span>Hit</span></li>
          </ul>
          <h3 class="sub">Used a skill<span class="hint">Check one if used</span></h3>
          <ul class="choices">
            {#each student.skills as skill (skill)}
              <li><span aria-hidden="true" class="square"></span><span>{skill}</span></li>
            {/each}
          </ul>
        </div>
      </div>
    </div>
  {/each}
</div>

<style>
  .staff-sheet {
    font-family: var(--font-sans);
    font-size: 9pt;
    line-height: 1.2;
    color: black;
  }
  .title {
    margin: 0 0 4pt;
    font-size: 19pt;
    font-weight: bold;
  }
  p {
    margin: 0 0 2pt;
  }
  /* Keeps the original's double spaces around the bar. */
  .header-line,
  .description {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .box {
    margin-top: 5pt;
    border: 0.6pt solid black;
    break-inside: avoid;
  }
  .box-head {
    display: flex;
    gap: 14pt;
    padding: 2pt 4pt;
    border-bottom: 0.5pt solid black;
  }
  .columns {
    display: grid;
    grid-template-columns: 35% 32% 33%;
  }
  .column {
    min-width: 0;
    overflow-wrap: anywhere;
    padding: 2pt 4pt;
  }
  .column + .column {
    border-left: 0.5pt solid black;
  }
  h3 {
    margin: 0 0 2pt;
    font-size: 8.4pt;
    font-weight: bold;
  }
  h3.sub {
    margin-top: 4pt;
  }
  .hint {
    margin-left: 4pt;
    font-size: 7.25pt;
    font-weight: normal;
  }
  .choices {
    list-style: none;
    margin: 0;
    padding: 0;
    font-size: 8.4pt;
  }
  .setting-choices {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    column-gap: 4px;
  }
  li {
    display: flex;
    gap: 3pt;
    align-items: flex-start;
    margin-bottom: 0;
    min-width: 0;
  }
  .square {
    flex: none;
    box-sizing: border-box;
    width: 8px;
    height: 8px;
    margin-top: 2px;
    border: 1px solid black;
  }
  @media screen {
    .staff-sheet {
      box-sizing: border-box;
      width: 8.5in;
      padding: 0.42in;
      background: white;
      border: 1px solid var(--color-border);
    }
  }
  @media print {
    .staff-sheet {
      page: staff-sheet;
    }
  }
</style>
