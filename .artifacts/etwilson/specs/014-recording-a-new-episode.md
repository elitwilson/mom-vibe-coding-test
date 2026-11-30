---
number: 014
story: STR-013
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-012]
scope_files:
  - src/lib/navigation/routes.ts
  - src/lib/navigation/routes.test.ts
  - src/App.svelte
  - src/App.svelte.test.ts
  - src/lib/screens/RecordScreen.svelte
  - src/lib/screens/RecordScreen.svelte.test.ts
  - src/lib/screens/RecordChoiceGroup.svelte
  - src/lib/screens/RecordChoiceGroup.svelte.test.ts
  - src/lib/screens/RecordOutcome.svelte
  - src/lib/screens/RecordOutcome.svelte.test.ts
  - src/lib/screens/SkillDialog.svelte
  - src/lib/screens/SkillDialog.svelte.test.ts
  - src/lib/screens/RecordTimeLine.svelte
  - src/lib/screens/RecordTimeLine.svelte.test.ts
  - src/lib/screens/RecordSteps.svelte
  - src/lib/screens/RecordSteps.svelte.test.ts
  - src/lib/screens/StudentsScreen.svelte
  - src/lib/screens/StudentsScreen.svelte.test.ts
  - src/lib/screens/StudentRowActions.svelte
  - src/lib/screens/StudentScreen.svelte
  - src/lib/screens/StudentScreen.svelte.test.ts
  - e2e/record-episode.e2e.ts
  - e2e/support/app.ts
  - e2e/layout.e2e.ts
  - docs/ui.md
---

# Feature: Recording a new episode

## Summary
A new Record screen at `#/students/<id>/record` lets a teacher record an episode for the student they chose. It is reached from a "Record an episode" button on each home row and from the Student page's primary action. It asks the original's three questions with the original's choices, stamps the time on the first setting or just-before tap, lets the teacher change the time, offers the skill chooser dialog, and saves through STR-012's `addEpisode`. After saving, the teacher stays on the screen with the original's "Saved for …" line and a link back to the student. On a phone (below 48rem) the questions are three steps on the same route, with a summary and step indicator, so each step's choices fit a 390×664 viewport without scrolling. On a computer all three questions show at once in three columns. Editing (STR-014) and the unsaved-episode guard (STR-015) extend this screen later. Until STR-015 ships, leaving the screen discards the draft.

---

## Requirements
- "Record an episode" on a home row and as the Student page's primary action both open `#/students/<id>/record` for that student.
- The route `#/students/<id>/record` shows the Record screen for that student. The document title is "Record an episode for <label> – Safe Hands Log". An unknown student id redirects home, as the other student routes do.
- The page header is titled "Record an episode for <label>" and has a back link "Back to <label>" to the Student page.
- The screen asks three questions, each a group labelled by its question text:
  - "What was happening?": the nine settings in `SETTING_CODES` order with `SETTING_LABELS` wording.
  - "What happened just before?": the six peer codes (`T W L P O U`) with `JUST_BEFORE_LABELS` wording, then "Adult gave a direction or correction" (`D`) visually set apart below them, in the same radio group.
  - "What did the student do?": a "Hit" toggle and a "Used a skill" button.
- Before any setting or just-before choice, the time line reads "Time fills in on your first tap" and there is no Change time button. Hit and Used a skill do not stamp the time.
- The first setting or just-before choice stamps the current time. The line then shows `formatLocalDateTime(time)` and a "Change time" button.
- "Change time" reveals an "Episode date and time" field (`datetime-local`, default step) holding the time, moves focus into it, and becomes "Done" (`aria-expanded="true"`). Changing the field updates the time line. "Done" hides the field.
- If the field is emptied, the line reads "Time fills in on your first tap", Change time / Done stays, and Save is disabled. Later choices do not re-stamp, as in the original.
- "Save episode" is disabled unless `isDraftComplete(draft)`.
- "Used a skill" (`aria-haspopup="dialog"`, `aria-pressed="false"`) opens a dialog titled "Which skill did the student use?". It lists the student's current skills as buttons and has "Cancel".
  - Choosing a skill closes the dialog. The button then shows the skill's name and has `aria-pressed="true"`.
  - While a skill is chosen, the dialog also offers "Clear skill", which resets the button to "Used a skill", not pressed.
  - Cancel closes the dialog without changing the skill.
- "Clear episode" resets the setting, the just-before answer, Hit, the skill and the time to the starting state, without confirmation. It also closes the time field, clears the status line, and on a phone returns to the first step.
- Saving calls `log.addEpisode(student.id, draftToEpisode(draft))`. On `saved` or `kept-for-session`:
  - The status line shows `episodeResultMessage('new', outcome, student.label, episode)`.
  - A "Done recording" link to the Student page is shown below the status line.
  - The form returns to the starting state: time unstamped, time field closed, phone on the first step.
- The status line and the "Done recording" link stay until the next episode's time stamps or Clear episode is pressed. The original clears its feedback the same way.
- A refused save (for example, the student was deleted in another window) leaves the draft as it was and shows no message. The App redirects home when the student is gone.
- On a phone (below 48rem, `WIDE_QUERY` false):
  - Only one question's choices are in the page at a time.
  - Choosing a setting moves to the just-before step, and choosing a just-before answer moves to the outcome step.
  - Tapping the already-selected choice on a revisited step also moves on.
  - The outcome step holds Hit, Used a skill, the time line, Save episode and Clear episode. Hit and Used a skill do not move between steps.
  - A summary and step indicator above the question shows the three steps, the current one, and the answers chosen so far. Activating a reached earlier step returns to it with its answer still selected.
  - Moving between steps is screen state, not history. The browser's Back button leaves the screen.
- Keyboard on a phone step:
  - Arrow keys move the selection within the radio group without advancing (the time still stamps on the first selection).
  - Enter on a selected choice advances and does not submit the form.
  - Space or a pointer tap on a choice advances.
- At a 390×664 viewport, each step's choices and its primary action are fully within the viewport without scrolling. For the first two steps the choices are the primary action, and for the outcome step it is Save episode. This also holds for the first step straight after a save, with the result line and Done recording link showing.
- Hit only takes 4 taps (setting, just before, Hit, Save episode). A skill only takes 5 taps (setting, just before, Used a skill, the skill, Save episode).
- On a computer (48rem and up), all three questions show at once in three columns. At 1280px the time line, Save episode and Clear episode are in the same view, and there is no horizontal scrolling. No step indicator is shown.
- The storage statement (`StorageStatus`) appears after the form.
- Every choice, button and link is at least 44×44px and is reachable and operable by keyboard. axe reports no violations on any phone step, the desktop layout, or the skill dialog.

---

## Scope

### In Scope
- The `record` route: its `Route` variant, `parseHash` and `hrefFor` cases, the `App.svelte` branch, the title and the unknown-id redirect.
- The Record screen and its parts, for a new episode only.
- The "Record an episode" row direct action and Student page primary action.
- An optional viewport `height` in `openApp`.
- The e2e spec with the no-scroll, tap-count, Back, screenshot and axe checks. A storage-statement placement check in `layout.e2e.ts`.
- `docs/ui.md`: the new route and the Record screen's parts.

### Out of Scope
- Edit mode, Save changes / Cancel edit, Delete episode, and the episode table (STR-014).
- The leave guard and `beforeunload` (STR-015).
- Report and staff-sheet links.
- Any change to `src/lib/domain/`. Everything the screen needs comes from STR-012's contract. A missing operation belongs in STR-012, not here.
- Changes to shared components in `src/lib/components/`.

---

## Technical Approach

### Consumed contract (STR-012, spec `013-episode-operations-and-recording-rules.md`, Exposed contract)
Use these exactly. Do not re-derive them.
- `src/lib/domain/episode-draft.ts`:
  - `EpisodeDraft`, `Clock`, `newDraft()`
  - `chooseSetting(draft, setting, now?)`, `chooseJustBefore(draft, justBefore, now?)`
  - `setHit(draft, hit)`, `chooseSkill(draft, skill)` (`''` clears), `setTime(draft, value)`
  - `isDraftComplete(draft)`, `draftToEpisode(draft, makeId?)`
- `src/lib/domain/episode-text.ts`:
  - `outcomeText(episode: Pick<Episode,'hit'|'skill'>)`
  - `episodeResultMessage(kind: 'new'|'edit', outcome: 'saved'|'kept-for-session', label, episode, locale?)`
- `StudentLog.addEpisode(studentId: string, episode: Episode): CommitResult`
- `formatLocalDateTime` (student-summary.ts) for the time line, so the line and the saved summary share one formatter.
- `isLocalDateTime` (model.ts), to decide whether the time line shows a time.

### Entry points
- `routes.ts`: add `{ name: 'record'; studentId: string }` to `Route`. Extend the student hash regex to accept `/skills` or `/record` (for example `^#\/students\/([^/]+)(?:\/(skills|record))?$`). `hrefFor` appends `/record`. STR-014 will add an edit route beside it, so keep the suffix handling table-like rather than nested ternaries.
- `App.svelte`: add a `record` view, `{ name: 'record', student }`. It is covered by the existing `routeStudent` lookup and redirect effect (which already covers every non-home route), the focus-heading effect (key `record:<id>`), and the title effect. Render `<RecordScreen {log} {router} {notices} student={view.student} />`.
- `StudentsScreen.svelte`: pass a `directActions` snippet to `StudentRowActions`. It renders `<Button href={hrefFor({name:'record', studentId})} aria-label="Record an episode for {label}">Record an episode</Button>` (secondary variant; the accessible name contains the visible text). `StudentRowActions.svelte` already renders `directActions` before More. Change it only if layout needs a wrapper with a gap.
- `StudentScreen.svelte`: fill the frame's `primaryAction` snippet with `<Button variant="primary" icon="plus" href={hrefFor({name:'record', studentId})}>Record an episode</Button>`. Use any existing icon name; `plus` exists.

### Components (all in `src/lib/screens/`, flat, following the existing naming)
| File | Responsibility |
| --- | --- |
| `RecordScreen.svelte` | The route-level screen. Owns the draft, the phone step, the time-field open state, the status message, save and clear. Renders the page header, status line, Done recording link, the form, and `StorageStatus` last. |
| `RecordChoiceGroup.svelte` | One question: a `<fieldset tabindex="-1">` with `<legend>` and radio "choice tiles". Optional set-apart options in the same radio group. |
| `RecordOutcome.svelte` | "What did the student do?": the Hit checkbox tile, the Used a skill button, and the `SkillDialog` it opens. |
| `SkillDialog.svelte` | The skill chooser, built on the shared `Dialog`. |
| `RecordTimeLine.svelte` | The time line, Change time / Done, and the "Episode date and time" `TextField`. |
| `RecordSteps.svelte` | The phone summary and step indicator. |

### Exposed contract (what STR-014 and STR-015 extend)

**Route**
```ts
export type Route =
  | { name: 'home' }
  | { name: 'student'; studentId: string }
  | { name: 'skills'; studentId: string }
  | { name: 'record'; studentId: string };
// parseHash('#/students/<enc id>/record') → { name: 'record', studentId }
// hrefFor({ name: 'record', studentId }) → '#/students/' + encodeURIComponent(studentId) + '/record'
```

**`RecordScreen.svelte` props**
```ts
{
  log: StudentLog;
  router: Router;          // shared screen prop; STR-015 registers its leave guard through it
  student: Student;
  notices: Notices;        // shared screen prop; STR-014's edit save uses notices.show
  now?: Clock;             // default () => new Date(); injected by tests
}
```
Internal state, named so later stories extend it rather than re-plumb it:
- `let draft = $state<EpisodeDraft>(newDraft())`. STR-015 reads `hasUnsavedChanges(draft)`. STR-014 initialises it with `draftFromEpisode(episode)` when it adds an `episode?: Episode` prop.
- `let step = $state<RecordStep>(0)`
- `let timeEditing = $state(false)`
- `let status = $state('')`, plus a flag for showing Done recording.
- `function resetForm(): void`. This is the single reset path that Save and Clear episode both call. It sets `draft = newDraft()`, `step = 0` and `timeEditing = false`, closes the skill dialog, then focuses the first question's fieldset with `preventScroll`. It never touches `status`; the callers decide that. STR-015 ends the draft through this path.
- The skill choices passed to `RecordOutcome` are a derived value, `const skillChoices = $derived(student.skills)`, so STR-014 can add the recorded skill in one place.

**`RecordChoiceGroup.svelte`**
```ts
// <script module>
export interface ChoiceOption<T extends string> { value: T; label: string }
// props (generics="T extends string")
{
  legend: string;
  name: string;                               // radio name, unique per group on the page
  options: readonly ChoiceOption<T>[];
  apartOptions?: readonly ChoiceOption<T>[];  // rendered below, visually separated, same radio name
  columns?: 2 | 3;                            // tile grid columns on a phone; default 2
  selected: T | null;
  onchoose: (value: T) => void;               // every selection change (stamps the time upstream)
  onadvance?: () => void;                     // the teacher confirmed a choice (see keyboard rule)
}
```

**`RecordOutcome.svelte`**
```ts
{
  hit: boolean;
  skill: string;                         // '' = none
  skillChoices: readonly string[];
  onhit: (hit: boolean) => void;
  onskill: (skill: string) => void;      // '' = Clear skill
}
```

**`SkillDialog.svelte`**
```ts
{
  open: boolean;                         // $bindable
  choices: readonly string[];
  selected: string;                      // '' = none; the matching choice gets aria-pressed="true"
  onchoose: (skill: string) => void;     // '' for Clear skill; the dialog closes itself after onchoose
}
```

**`RecordTimeLine.svelte`**
```ts
{
  localDateTime: string | null;          // draft.localDateTime
  editing: boolean;                      // $bindable; the parent resets it
  onchange: (value: string) => void;     // → setTime
}
```

**`RecordSteps.svelte`**
```ts
// <script module>
export type RecordStep = 0 | 1 | 2;
// props
{
  current: RecordStep;
  answers: readonly [string | null, string | null, string | null]; // setting label, just-before label, outcomeText or null
  ongoto: (step: RecordStep) => void;
}
```
A step is reachable when every earlier answer is non-null. Reached steps other than the current one are buttons. The current step and unreached steps are plain text.

### Behaviour details
- **Phone or computer:** `const wide = new MediaQuery(WIDE_QUERY)` (from `svelte/reactivity` and `../components/media`), the same as `ResponsiveList`.
  - On a computer, all three groups render in `md:grid md:grid-cols-3`. The third column holds the outcome group, then the time line, Save episode and Clear episode. Within each column the tiles are one column.
  - On a phone, `{#if}` renders only the current step's group. The outcome step also renders the time line, Save and Clear.
  - The step value survives a resize but is ignored on a computer.
- **Choice tiles:** a `<label class="relative …">` wrapping `<input type="radio" class="absolute inset-0 size-full cursor-pointer appearance-none opacity-0">` and the text.
  - The input covers the whole tile, so `checkScreen`'s 44px check (which measures `input`) passes. A 1px visually hidden input, as in the original, would fail it.
  - Selected styling uses built-in Tailwind v4 variants, `has-checked:` (`bg-primary-soft border-primary font-semibold`). Focus uses `has-focus-visible:outline-3 outline-focus outline-offset-2`.
  - No arbitrary `[...]` values and no hex, per `docs/ui.md` tokens.
  - `checked={selected === option.value}`, with `onchange` calling `onchoose`.
  - The Hit tile uses the same structure with a checkbox.
- **Advancing (phone):**
  - `RecordChoiceGroup` calls `onadvance` on a radio's `click` unless the latest keydown in the group was an arrow key. Browsers fire `click` for arrow-key selection, so the arrow flag is what tells the cases apart. `click` also fires for a pointer tap, Space and screen-reader activation, and for tapping the already-checked radio, which `change` would miss.
  - Enter on a radio: `preventDefault()` (no implicit form submission), then `onadvance` when the group has a selection.
  - `RecordScreen` ignores `onadvance` on a computer.
- **Focus on step change (phone):** after advancing or going to a step, focus that step's fieldset (`tabindex="-1"`) with `{ preventScroll: true }`, after `tick()`. Do not move focus on first render.
- **Stamping:** call `chooseSetting(draft, v, now)` / `chooseJustBefore(draft, v, now)`. When the draft's `localDateTime` goes from `null` to non-null, clear `status` and hide Done recording.
- **Time line:**
  - Text: `isLocalDateTime(localDateTime) ? formatLocalDateTime(localDateTime) : 'Time fills in on your first tap'`.
  - The Change time button renders only when `localDateTime !== null`. It has `aria-expanded={editing}` and `aria-controls` the field's wrapper.
  - The field is `TextField type="datetime-local" label="Episode date and time"`, with its value from `localDateTime ?? ''`. `oninput` calls `onchange`. On opening, focus the input.
- **Save:** `<form onsubmit>` with `preventDefault`, and the Save `Button type="submit" variant="primary" disabled={!isDraftComplete(draft)}`. On a phone it is full width.
  - On a commit, set `status = episodeResultMessage('new', result.outcome, student.label, episode)`, show Done recording, then `resetForm()`.
  - Clear episode is a secondary `type="button"`. It calls `resetForm()` and clears the status.
- **Layout order** (top to bottom):
  1. `PageHeader`
  2. `<p role="status">` (always present)
  3. Done recording link (`Button href` secondary, or a text link at least 44px tall), when shown
  4. `RecordSteps` (phone only)
  5. the form
  6. `StorageStatus`
  The status sits near the top, per `docs/ui.md`.
- **Step 1 on a phone** uses `columns={3}`: the original uses three columns from 360px. That keeps step 1 within 664px even with the result line showing.

### Key design decisions
- **Six small components rather than one large screen file.** STR-014 and STR-015 each change specific parts: skill choices, initial draft, button labels, the guard. Stable props make those edits local.
- **Native radios and a checkbox in tiles,** as the original and the story suggest. They keep group semantics and keyboard behaviour for free, and the arrow-key rule keeps auto-advance from fighting arrow navigation.
- **Rendering only the current step on a phone,** rather than hiding the others with CSS. This makes "only one question's choices are visible" true for assistive technology too, and keeps the page height small.
- **The time line uses `formatLocalDateTime`,** not the original's weekday format. STR-012 keeps one date formatter, and the saved summary already uses it.
- **"Done recording" link text** is my choice. The story requires a link back to the student after saving. Its own text avoids two identically named links beside the header's "Back to <label>".

---

## Success Criteria
- [ ] `parseHash('#/students/a%2Fb/record')` returns `{ name: 'record', studentId: 'a/b' }`, and `hrefFor({ name: 'record', studentId: 'a/b' })` returns `'#/students/a%2Fb/record'`. `'#/students//record'` returns `null`.
- [ ] App at `#/students/<known>/record` renders an `h1` "Record an episode for Sam" and the title `Record an episode for Sam – Safe Hands Log`. An unknown id rewrites to `#/` and shows Students.
- [ ] Each home row has a link with accessible name "Record an episode for <label>" and href `#/students/<enc id>/record`. The Student page's primary-action area has a link "Record an episode" with the same href.
- [ ] Setting radios are the nine `SETTING_LABELS` in `SETTING_CODES` order, inside a group named "What was happening?". Just-before radios are the seven `JUST_BEFORE_LABELS` in `JUST_BEFORE_CODES` order, inside a group named "What happened just before?", with "Adult gave a direction or correction" in a separate container after the other six. The outcome group "What did the student do?" contains the checkbox "Hit" and the button "Used a skill".
- [ ] On first render the time line reads "Time fills in on your first tap" and there is no "Change time" button. Checking Hit first leaves it so.
- [ ] With `now = () => new Date(2026, 2, 5, 9, 7)`, choosing a setting shows `formatLocalDateTime('2026-03-05T09:07')` and a "Change time" button.
- [ ] Clicking "Change time" shows the field labelled "Episode date and time" with value `2026-03-05T09:07`. The button then reads "Done" with `aria-expanded="true"`. Setting the field to `2026-03-01T14:30` changes the line to `formatLocalDateTime('2026-03-01T14:30')`. Clicking "Done" removes the field.
- [ ] Emptying the field makes the line read "Time fills in on your first tap" and disables "Save episode".
- [ ] "Save episode" is disabled until a setting, a just-before answer and Hit (or a skill) are chosen. It is enabled for setting + just before + Hit, and for setting + just before + skill only.
- [ ] "Used a skill" opens a dialog named "Which skill did the student use?" listing the student's skills and "Cancel", with no "Clear skill".
  - Choosing "Use words" closes the dialog, the button's name becomes "Use words" with `aria-pressed="true"`.
  - Reopening shows "Clear skill". Clicking it resets the button to "Used a skill" with `aria-pressed="false"`.
  - Cancel leaves the skill unchanged.
- [ ] "Clear episode" after choosing everything resets: no radio checked, Hit unchecked, skill button "Used a skill" not pressed, time line "Time fills in on your first tap", no Change time button, status empty.
- [ ] Saving a complete draft with a working store adds exactly one episode with the chosen values to `log.students` for that student. The status line reads `Saved for Sam · ` + the summary. A "Done recording" link to `#/students/<id>` is shown. The form is back in its starting state.
- [ ] With a store whose writes fail, the status line reads `Added for this session. Download the log before closing. · ` + the summary, and the episode is in memory.
- [ ] After a save, choosing the next setting clears the status line and hides Done recording.
- [ ] Phone (`setViewportWide(false)`):
  - Only the setting group is present initially.
  - Clicking a setting shows only the just-before group, and clicking a just-before answer shows only the outcome group, with Hit, Used a skill, the time line, Save episode and Clear episode.
  - Checking Hit or choosing a skill does not change the step.
- [ ] Phone: the step indicator marks the current step with `aria-current="step"` and shows the chosen setting and just-before labels. Activating step 1 from the outcome step shows the setting group with the chosen radio still checked. Clicking that same checked radio returns to step 2.
- [ ] Phone: a keydown ArrowRight followed by the `click` the browser fires does not advance. Enter on a checked radio advances and does not submit the form (no episode added).
- [ ] Phone: after a save, the setting group (step 1) is shown.
- [ ] Wide (`setViewportWide(true)`): all three groups are present at once, there is no step indicator, and choosing a setting does not hide it.
- [ ] `StorageStatus` text is after the form in document order.
- [ ] E2E at 390×664, opened at `#/students/sam/record`: for steps 1 and 2 every radio's bounding box lies within `y ∈ [0, 664]` with `window.scrollY === 0`. On the outcome step Hit, Used a skill and Save episode do too. The same holds for step 1 straight after a save.
- [ ] E2E at 390×664: exactly 4 clicks (a setting radio, a just-before radio, Hit, Save episode) produce the status text `Saved for Sam · …` with one stored episode, `hit: true` and `skill: ''`. Exactly 5 clicks (setting, just before, Used a skill, "Use words", Save episode) produce one with `hit: false` and `skill: 'Use words'`.
- [ ] E2E: from the Student page, "Record an episode" opens the record route. After advancing to step 2, `page.goBack()` lands on `#/students/sam`.
- [ ] E2E: on a phone, focusing a setting radio and pressing ArrowRight keeps the setting group shown with the next radio checked. Pressing Enter then shows the just-before group.
- [ ] E2E: `checkScreen` passes (axe, no horizontal scroll, 44px targets) and saves screenshots for `record-step-1`, `record-step-2` and `record-step-3` at 390, `record-desktop` at 1280, and `record-skill-dialog` at 390 and 1280.
- [ ] E2E at 1280×900: all three group legends are visible together, and the time line, Save episode and Clear episode bounding boxes lie within the viewport.
- [ ] `layout.e2e.ts` at both widths: the storage statement's top is below the bottom of Save episode on the Record screen.
- [ ] `pnpm type-check`, `pnpm lint`, `pnpm test` and `pnpm test:e2e` pass.

---

## Tasks
- [ ] **Route, App branch and entry points:**
  - Add the `record` route to `routes.ts`, with tests in `routes.test.ts` that extend the existing `parseHash` / `hrefFor` describes.
  - Add the App branch, title and focus key, with tests in `App.svelte.test.ts`.
  - Create `RecordScreen.svelte` as a shell: the page header with its back link, the status line, and `StorageStatus`.
  - Add the `directActions` snippet in `StudentsScreen.svelte` and the `primaryAction` snippet in `StudentScreen.svelte`, with component tests for both.
  - Fully tested before the next task.
- [ ] **Question parts:**
  - Build `RecordChoiceGroup.svelte`, including the advance and keyboard rule.
  - Build `RecordTimeLine.svelte`, `SkillDialog.svelte` and `RecordOutcome.svelte`.
  - Each gets its own `*.svelte.test.ts` covering its props contract: emit-side behaviour such as `onchoose`, `onadvance`, `onskill('')` and `onchange`.
  - Test that a component emits its events, not that the shared `Dialog` or `TextField` work.
- [ ] **RecordScreen wiring (computer layout, save, clear):**
  - Wire the draft functions, Save, Clear, the result status, Done recording, and `resetForm` in `RecordScreen.svelte`.
  - Lay out three columns on a wide screen.
  - Write `RecordScreen.svelte.test.ts` with the wired behaviour: stamping, time editing, completeness, the skill round trip, save (saved and failed-write stores), clear, and the status clearing on the next stamp. These are the container-side halves of the emits tested in the previous task.
- [ ] **Phone steps:**
  - Build `RecordSteps.svelte` with its tests.
  - Add step state, advancing, going back, focus on step change, and reset to step 1 on save and clear in `RecordScreen.svelte`, with phone-mode tests (`setViewportWide(false)`).
- [ ] **E2E and docs:**
  - Add the optional `height` to `openApp` in `e2e/support/app.ts` (default 900).
  - Write `e2e/record-episode.e2e.ts` with the no-scroll, tap-count, Back, arrow-key, desktop-view and `checkScreen` criteria.
  - Add the storage-placement check in `layout.e2e.ts`.
  - Update `docs/ui.md`: the record route under "Screens and navigation", the Record screen's parts and extension points, and the choice-tile pattern (full-size transparent input, `has-checked:`).

**Size:** this is one run. If an executor must split it, the story's split falls on the task boundary:
- (a) tasks 1–3, plus the desktop and entry-point parts of task 5
- (b) task 4, plus the phone parts of task 5

---

## Considerations
- **Existing tests run wide.** `src/test-setup.ts` calls `setViewportWide(true)` before each test, so phone tests must call `setViewportWide(false)` themselves. `MediaQuery` reads `matchMedia` at construction, so set it before `render`.
- **The `checkScreen` 44px rule measures every `input`.** The radio and checkbox must fill their tile (see Behaviour details), or the check fails. The skill dialog's buttons and the Done recording link need `min-h-target` as well.
- **The status line on a phone** pushes step 1 down after a save. Three-column settings keep it within 664px, and the e2e check after a save proves it. If it still overflows, shorten vertical gaps in the record screen. Do not truncate the message.
- **No horizontal overflow on a phone** with a long label or a long skill name on the Used a skill button. Allow wrapping (`min-w-0`, `break-words`) in tiles and the step summary.
- **Enter on a radio inside a `<form>`** triggers implicit submission when Save is enabled. The phone handler must `preventDefault`. On a computer, implicit submission is allowed when the draft is complete, which is native form behaviour.
- **Dialog focus return:** `Dialog` returns focus to the opener (Used a skill), which stays mounted. Keep `SkillDialog` mounted inside `RecordOutcome`, rather than under an `{#if}` that unmounts it on close.
- **`resetForm` after save:** Save becomes disabled, and on a phone it unmounts. Without the explicit focus on the first fieldset, focus would drop to `<body>`.
- **Only `addEpisode`'s `saved` and `kept-for-session` produce a message.** `student-not-found` and `id-in-use` are not reachable through the UI in a normal session, so do not invent wording for them.
- **Don't test framework behaviour:** not Svelte's reactivity, not `Dialog`'s Escape handling, not `TextField`'s label wiring. Each test should prove something the screen's own code decides.
- **Name tests by behaviour.** No spec, story or epic numbers in code, comments or test names.
- **Record assumptions in the run's `decisions.md`**, including any layout spacing chosen to meet the no-scroll measure.
