---
number: 009
story: STR-009
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-007, STR-008]
scope_files:
  - src/lib/domain/student-label.ts
  - src/lib/domain/student-label.test.ts
  - src/lib/domain/student-setup.ts
  - src/lib/domain/student-setup.test.ts
  - src/lib/domain/student-log.ts
  - src/lib/domain/student-log.test.ts
  - src/lib/navigation/routes.ts
  - src/lib/navigation/routes.test.ts
  - src/lib/screens/notice.svelte.ts
  - src/lib/screens/notice.svelte.test.ts
  - src/lib/screens/AddStudentDialog.svelte
  - src/lib/screens/AddStudentDialog.svelte.test.ts
  - src/lib/screens/SkillsScreen.svelte
  - src/lib/screens/SkillsScreen.svelte.test.ts
  - src/lib/screens/StudentsScreen.svelte
  - src/lib/screens/StudentsScreen.svelte.test.ts
  - src/lib/screens/StudentScreen.svelte
  - src/App.svelte
  - src/App.svelte.test.ts
  - e2e/add-student-and-skills.e2e.ts
  - e2e/support/app.ts
  - docs/ui.md
---

# Feature: Adding a student and editing skills

## Summary
A teacher adds a student from the Students home screen through a small dialog with one label field. The label rules and wording are the original's. The new student gets a fresh id, the original's four default skills, the default episode description and no episodes. Because those defaults are generic, the app then takes the teacher straight to the new student's Skills screen (`#/students/<id>/skills`), which shows the add result ("Student A added."). The Skills screen shows four skill fields with the original's suggested wording, which the teacher can pick from or type over. It validates and saves with the original's messages and shows EPIC-002's storage status. Skills can also be reached from the row's "More" menu and from the Student page. The label and skill rules are plain domain functions, and STR-010's restore label-clash dialog reuses the label rule.

---

## Requirements

### Label rule (domain, shared)
- A label is trimmed before it is checked or stored.
- A trimmed label that is empty, longer than 24 characters, or equal to an existing student's label ignoring case is refused. The rule can be told to ignore one student id (for restore, where the imported student may match its own stored copy).

### Adding a student
- Home shows an "Add student" primary action in the page header whenever at least one student exists. With no students, the empty state's "Add your first student" opens the same dialog. The empty state itself gains no second action.
- The dialog is titled "Add a student". It has one text field labelled "New student label" (placeholder "Student A", `maxlength` 24, autocomplete off), a primary submit button "Add student" and a secondary "Cancel" button. The field is empty and focused each time the dialog opens. Enter in the field submits.
- A refused label shows "Enter a different student label." as the field's error. Nothing is added and the dialog stays open. This applies to all three refusal reasons, and also when `StudentLog.addStudent` itself refuses (for example a label that another window added a moment ago).
- A valid label creates a student with a new stable id (`createId()`), the label as trimmed, skills `["Use words", "Take deep breaths", "Walk away", "Ask for help"]`, `episodeDescription` equal to `DEFAULT_EPISODE_DESCRIPTION`, and no episodes. It is saved through `StudentLog.addStudent`.
- After a successful add, the dialog closes and the app navigates (pushing a history entry) to `#/students/<new id>/skills`. That screen shows a dismissible success notice (the shell's notice banner) reading "<label> added." when the outcome was `saved`, or "<label> added for this session." when it was `kept-for-session`. The notice goes away when it is dismissed, when the skills are saved, or when the teacher moves to another screen.
- Cancel or Escape closes the dialog without adding anything.

### Skills screen (`#/students/<id>/skills`)
- The `h1` is "Skills for <label>". A back link with visible text "Back to <label>" points to the Student page (`#/students/<id>`). `document.title` is "Skills for <label> – Safe Hands Log".
- An unknown student id on this route shows the home screen and rewrites the address to `#/`, as STR-008 does for the Student page. This also applies when the student disappears while the screen is open.
- Under the header is the original's sentence: "Enter one to four skills the student is working on. Leave unused fields blank."
- Four text fields, labelled "Skill 1" to "Skill 4", are filled with the student's current skills in order, with unused fields blank. Each has `maxlength` 40 (the original's) and offers the original's suggestions through one shared `<datalist>`: "Ask for help", "Ask for a turn", "Ask for a break", "Say “Please stop”", "Say “I need space”", "Step away", "Take three slow breaths", "Show a help or break card". Any other text is accepted.
- A primary submit button "Save skill labels".
- One status line (`role="status"`) shows each save attempt's message. It is empty when the screen opens. The add result arrives as a notice, not in this line.
- On save, values are trimmed and blanks are dropped:
  - no values left → "Enter at least one skill.", nothing saved
  - two values equal ignoring case → "Give each skill a different name.", nothing saved
  - otherwise the skills are stored in the order entered. The message is "Skill labels saved for <label>." when saved, or "Skill labels updated for this session." when kept for the session only. The four fields then re-show the saved list compacted, with blanks moved to the end.
- Saved episodes keep the skill wording they were recorded with. Renaming or removing a skill never rewrites an episode.
- Edits that are not saved are simply dropped on leaving. There is no leave-guard. Leaving the screen reached from adding keeps the four default skills, which were saved at add time.
- EPIC-002's storage status is shown on this screen.
- Field values are set when the screen opens for a student and after each successful save. A snapshot change from elsewhere (another window) updates the header label but does not overwrite fields the teacher is editing.

### Reaching Skills
- Each row's "More" menu has an item "Skills" that navigates to that student's Skills screen. Because this is the first item, the "More" button now appears on every row, named "More actions for <label>".
- The Student page's management area has a secondary button-styled link "Skills" to `#/students/<id>/skills`.

---

## Scope

### In Scope
- Domain: label rule, default skills, suggested skills, new-student builder, skill normalization and validation, and `StudentLog.setSkills`.
- The `skills` route variant, its parsing, its `hrefFor`, and its screen branch in `App.svelte` with the unknown-id redirect and the document title.
- The cross-screen notice mechanism (`notice.svelte.ts`): created in `App.svelte`, passed to every screen as a `notices` prop, and rendered by the shell with the shared Banner. This story is the first to need it. STR-010 and STR-011 consume it.
- `AddStudentDialog`, the header "Add student" action, and wiring the empty-state "Add your first student" to it.
- `SkillsScreen`, the row "More" item "Skills", and the Student page "Skills" management action.
- E2E: flows, screenshots and axe for the add dialog and the Skills screen at 390 and 1280.
- One short entry in `docs/ui.md`'s "Screens and navigation" section: the `notices` prop, when to use it (a result that must survive a route change) and when not to (a result on the same screen goes in that screen's status line).

### Out of Scope
- Renaming a label (the original cannot do it)
- Editing the episode description (the staff-sheet theme)
- A leave-guard on the Skills screen
- Download, restore and delete, and their menu items and actions (STR-010, STR-011). STR-010 reuses `checkStudentLabel` but its dialog is not built here.
- Changing `decideRestore`/`applyRestore` to use the new label rule (STR-010 decides that)
- Enforcing the 40-character skill limit in the domain (input attribute only, as in the original)

---

## Technical Approach

- **Entry points / interfaces:** `StudentsScreen.svelte` (header action, empty-state action, row menu item, the dialog), `StudentScreen.svelte` (management area), and `App.svelte` (the new route branch). Domain functions are called from the screens.

- **Key modules / components:**
  - `src/lib/domain/student-label.ts`: the label rule. It is plain TS, unit tested in Node, and STR-010 imports it.
  - `src/lib/domain/student-setup.ts`: `DEFAULT_SKILLS`, `SUGGESTED_SKILLS`, `MAX_SKILL_LENGTH`, `createNewStudent`, `checkSkills`, `skillFieldValues`.
  - `src/lib/domain/student-log.ts`: adds `setSkills`.
  - `src/lib/navigation/routes.ts`: adds the `skills` variant.
  - `src/lib/screens/notice.svelte.ts`: the cross-screen notice, a one-slot rune-backed store.
  - `src/lib/screens/AddStudentDialog.svelte`: STR-007 `Dialog`, `TextField` and `Button`. It owns label validation and the `addStudent` call, then reports success up.
  - `src/lib/screens/SkillsScreen.svelte`: `PageHeader`, the intro, the form with four `TextField`s, the `<datalist>`, `Button`, the status line and `StorageStatus`.

- **Data model:** there is no new stored data. A student is created in the EPIC-002 `Student` shape. Skills are `string[]` of length 1–4, trimmed, non-empty and distinct ignoring case. The domain never stores a value that would fail `isStudent`, because a failing record would lock the whole log on the next load.

- **Exposed contract** (STR-010 and STR-011 build against these exact names):
  ```ts
  // src/lib/domain/student-label.ts
  export const MAX_LABEL_LENGTH = 24;
  export type LabelCheck =
    | { ok: true; label: string }                                   // trimmed
    | { ok: false; reason: 'empty' | 'too-long' | 'in-use' };
  /** Trims, then refuses empty, > MAX_LABEL_LENGTH (UTF-16 units, matching the input's maxlength),
   *  or equal ignoring case (toLowerCase, as StudentLog does) to a student's label other than exceptId's. */
  export function checkStudentLabel(
    input: string,
    students: readonly Pick<Student, 'id' | 'label'>[],
    options?: { exceptId?: string },
  ): LabelCheck;

  // src/lib/domain/student-setup.ts
  export const DEFAULT_SKILLS: readonly string[];   // ['Use words', 'Take deep breaths', 'Walk away', 'Ask for help']
  export const SUGGESTED_SKILLS: readonly string[]; // the eight suggestions, in the order listed above, with curly quotes U+201C/U+201D
  export const MAX_SKILL_LENGTH = 40;
  /** New student with defaults; skills is a fresh copy of DEFAULT_SKILLS. Label is used as given (callers pass a checked label). */
  export function createNewStudent(label: string, id?: string /* default createId() */): Student;
  export type SkillsCheck =
    | { ok: true; skills: string[] }                                // trimmed, blanks dropped, order kept
    | { ok: false; reason: 'none' | 'duplicate' | 'too-many' };
  /** Checks in this order: none, duplicate (ignoring case), too-many (> MAX_SKILLS). */
  export function checkSkills(values: readonly string[]): SkillsCheck;
  /** Skills padded with '' to MAX_SKILLS entries: the four field values. */
  export function skillFieldValues(skills: readonly string[]): string[];

  // src/lib/domain/student-log.ts (new method on StudentLog)
  /** Non-destructive. Stores checkSkills(skills).skills on the student with that id.
   *  Refused 'student-not-found' before any save. Throws RangeError when checkSkills refuses
   *  (callers validate first; this keeps an unloadable record from ever being written). */
  setSkills(studentId: string, skills: readonly string[]): CommitResult;

  // src/lib/navigation/routes.ts
  export type Route =
    | { name: 'home' }
    | { name: 'student'; studentId: string }
    | { name: 'skills'; studentId: string };
  // parseHash('#/students/<enc id>/skills') → { name: 'skills', studentId }
  // hrefFor({ name: 'skills', studentId }) → '#/students/' + encodeURIComponent(id) + '/skills'

  // src/lib/screens/notice.svelte.ts  (contract fixed by the lead)
  export interface Notices {
    /** The notice to show, or null. Reactive ($state-backed): reading it in a template or $derived tracks it. */
    readonly current: string | null;
    /** Sets the notice, replacing any current one. */
    show(message: string): void;
    /** Removes the notice. */
    clear(): void;
  }
  export function createNotices(): Notices;
  ```
  Svelte props:
  - `AddStudentDialog.svelte`: `{ open: boolean ($bindable); log: StudentLog; onadded: (student: Student, outcome: 'saved' | 'kept-for-session') => void }`
  - `SkillsScreen.svelte`: `{ log: StudentLog; router: Router; student: Student; notices: Notices }`
  - Added to STR-008's screens: `StudentsScreen.svelte` and `StudentScreen.svelte` each gain a `notices: Notices` prop, passed by `App.svelte`. `StudentScreen` does not use it in this story; it is added now so STR-011 needs no prop change.

- **Wiring:**
  - `StudentsScreen.openAddStudent()` sets `addOpen = true`. The header `actions` snippet renders `<Button variant="primary" icon="plus" onclick={openAddStudent}>Add student</Button>` only when `students.length > 0`. The empty state's existing button keeps calling `openAddStudent`.
  - `onadded(student, outcome)`: `notices.show(outcome === 'saved' ? `${student.label} added.` : `${student.label} added for this session.`)`, then `router.navigate({ name: 'skills', studentId: student.id })`. `show` comes before `navigate` (see the App rule below). The dialog sets `open = false` before calling `onadded`.
  - `rowMenuItems(student)` returns `[{ label: 'Skills', onselect: () => router.navigate({ name: 'skills', studentId: student.id }) }]`. Download and Delete are appended after it by later stories.
  - `StudentScreen` fills `management` with `<Button href={hrefFor({ name: 'skills', studentId: student.id })}>Skills</Button>`.
  - `App.svelte` adds a `skills` branch that looks up the student in the snapshot. If the student is missing, it calls `router.replace({ name: 'home' })`, as the student branch does. It also sets the title and renders `SkillsScreen`.
  - **Notices in `App.svelte`:** `const notices = createNotices()`, passed as `notices` to `StudentsScreen`, `StudentScreen` and `SkillsScreen`. Inside `<main>`, after the other-window banner and before the screen, App renders `{#if notices.current}<Banner tone="success" ondismiss={() => notices.clear()} dismissLabel="Dismiss">{notices.current}</Banner>{/if}`. After Dismiss, focus moves to `main h1`, as for the other-window banner.
  - **A notice lasts for one screen.** In its router subscription, on each route change after first render, App clears a notice that was already current at the previous route change. A notice shown just before a navigation therefore appears on the screen it navigates to, and goes away when the teacher moves on. App keeps a plain (non-reactive) `noticeAtLastRouteChange` variable: on each route change, `if (notices.current !== null && notices.current === noticeAtLastRouteChange) notices.clear()`, then `noticeAtLastRouteChange = notices.current`. Callers must call `show` before `navigate`, never after awaiting it.
  - `SkillsScreen` shows no arrival message of its own, because the shell's notice banner carries "<label> added.". On submit it first calls `notices.clear()`, so the add result and the save result are never shown together. It keeps `values = $state(skillFieldValues(student.skills))`, reset only when `student.id` changes. Its form `onsubmit` calls `preventDefault`, then runs `checkSkills(values)`, then `log.setSkills(...)`, then sets its status-line message and `values = skillFieldValues(check.skills)`. For a refused `student-not-found` it shows no message, because the App redirect handles it.
  - Each `TextField` gets `list="suggested-skills"`, `maxlength={MAX_SKILL_LENGTH}` and `autocomplete="off"`. `list` and `autocomplete` pass through TextField's `...rest`/props to the `<input>`. The add dialog's field gets `data-initial-focus` through `...rest`.
  - Messages are passed in by the screens. Components carry no wording, per STR-007.

- **Depended-on contracts.** This spec is built only from the accepted specs 007 and 008. Paths are under `src/lib/components/` and `src/lib/screens/`, imported by relative path.
  - `Dialog { open ($bindable); title; children; actions?; closeLabel?; onclose? }`. Initial focus goes to `[data-initial-focus]`. Focus returns to the opener on close.
  - `TextField { label; value ($bindable); hint?; error?; maxlength?; autocomplete?; id?; ...rest }`. `error` sets `aria-invalid` and `aria-describedby`.
  - `Button { variant?; type?; href?; icon?; onclick?; children; ...rest }`. `IconName` includes `'plus'`.
  - `PageHeader { title; back?: { href; label }; actions?: Snippet }`.
  - `MenuItem { label; onselect; tone? }`. MenuButton focuses the trigger before calling `onselect`.
  - `StudentRowActions` shows "More" only when `menuItems.length > 0`.
  - STR-008 extension points: `rowMenuItems`, `openAddStudent`, the PageHeader `actions` on home, `StudentPageFrame`'s `management` snippet filled from `StudentScreen.svelte`, and the new-route recipe (a `Route` variant, `parseHash`/`hrefFor`, and an `App.svelte` branch with the unknown-id redirect).
  - `Router.navigate`/`replace`, and `openApp`/`checkScreen`/`SCREEN_WIDTHS` in `e2e/support/app.ts`.
  - If the implemented code differs from these specs, follow the code and record the difference in `decisions.md`.

- **Key design decisions:**
  - **`setSkills` (non-destructive) instead of `replaceStudent` (destructive).** The story says to save through `replaceStudent`. But `replaceStudent` is destructive: on a failed save it refuses and leaves memory unchanged, and after a read failure it refuses every time. That cannot produce the story's required "Skill labels updated for this session." outcome. It would also stop a teacher in session-only mode from ever setting skills, whereas the original applies the change in memory. A skills edit loses no recorded data, because episodes keep their wording. Spec 004 explicitly left "set skills" as a later operation. `setSkills` therefore commits as non-destructive and returns `saved` or `kept-for-session`. It throws on invalid input instead of adding a new `CommitResult` reason, so the union that STR-010 handles is unchanged.
  - **The label rule returns reasons, not wording.** Every refusal shows the same original message on the add dialog. STR-010 chooses its own wording for the restore clash.
  - **The 24-character limit is enforced in the domain as well as by `maxlength`,** so restore and any later caller get the same rule. The 40-character skill limit stays input-only, as in the original.
  - **Cross-screen notice (lead's contract), not router state.** History state would replay the message on reload or Back. An in-memory store owned by the shell and shown with the shared Banner survives exactly one route change. Reload drops it, which is correct for a transient result. STR-011 reuses it for "<label> was deleted.".
  - **`h1` "Skills for <label>"** rather than the bare label, so the Skills screen and the Student page do not share an identical heading. The label is still the header's subject.
  - **Native `<datalist>`** as in the original. It gives free text plus suggestions, is supported by iOS Safari and Chrome on Android, and needs no custom combobox.

---

## Success Criteria
- [ ] `checkStudentLabel('  Student A  ', [])` → `{ ok: true, label: 'Student A' }`. `checkStudentLabel('   ', [])` → `reason: 'empty'`. A 25-character label → `reason: 'too-long'`, and a 24-character label is accepted. `checkStudentLabel('student a', [{ id: '1', label: 'Student A' }])` → `reason: 'in-use'`. The same call with `{ exceptId: '1' }` → ok.
- [ ] `createNewStudent('Student A', 'id-1')` deep-equals `{ id: 'id-1', label: 'Student A', skills: ['Use words', 'Take deep breaths', 'Walk away', 'Ask for help'], episodeDescription: DEFAULT_EPISODE_DESCRIPTION, episodes: [] }`. Mutating its `skills` does not change `DEFAULT_SKILLS`. Without an id it gets a UUID-shaped id that differs between two calls.
- [ ] `SUGGESTED_SKILLS` equals exactly `['Ask for help', 'Ask for a turn', 'Ask for a break', 'Say “Please stop”', 'Say “I need space”', 'Step away', 'Take three slow breaths', 'Show a help or break card']`.
- [ ] `checkSkills(['', ' Walk away ', '', 'Ask for help'])` → `{ ok: true, skills: ['Walk away', 'Ask for help'] }`. `checkSkills(['', ' ', '', ''])` → `reason: 'none'`. `checkSkills(['Walk away', 'walk AWAY', '', ''])` → `reason: 'duplicate'`. Five non-blank values → `reason: 'too-many'`. `skillFieldValues(['A', 'B'])` → `['A', 'B', '', '']`.
- [ ] `setSkills` on a saving log returns `{ outcome: 'saved' }`, and a new `StudentLog` over the same store reads the new skills in order. With writes failing it returns `{ outcome: 'kept-for-session' }`, the in-memory student has the new skills, and the mode is `session-only`. An unknown id → `{ outcome: 'refused', reason: 'student-not-found' }`. `setSkills(id, [])` throws `RangeError` and changes nothing.
- [ ] After `setSkills` renames or removes a skill, an existing episode whose `skill` was `'Walk away'` still has `skill: 'Walk away'`, both in memory and in the stored record.
- [ ] `parseHash('#/students/a%2Fb/skills')` → `{ name: 'skills', studentId: 'a/b' }`. `hrefFor({ name: 'skills', studentId: 'a/b' })` → `'#/students/a%2Fb/skills'`. `parseHash('#/students/x/other')` → `null`.
- [ ] `createNotices()`: `current` starts `null`. After `show('A')` it is `'A'`, after `show('B')` it is `'B'`, and after `clear()` it is `null`. Two stores created separately do not share state.
- [ ] AddStudentDialog: submitting "  Student A  " calls `onadded` with a student labelled "Student A" that carries the defaults, and `log.students` contains it. Submitting "" or a case-insensitive duplicate shows "Enter a different student label." as the field's error (input `aria-invalid="true"`), does not call `onadded` and adds nothing. Cancel closes without adding. When `log.addStudent` refuses `label-in-use` (a label added to the log after the check, e.g. the test calls `addStudent` directly between the check and the commit, or the log is stubbed), the same error is shown.
- [ ] AddStudentDialog over a log whose writes fail: `onadded` receives outcome `'kept-for-session'`.
- [ ] StudentsScreen: with students, a header button "Add student" opens the dialog. With none, "Add your first student" opens it, and no header "Add student" button is shown. Each row has a "More actions for <label>" button whose "Skills" item calls `router.navigate({ name: 'skills', studentId })`.
- [ ] StudentsScreen add wiring: after a successful add, the `notices` prop's `current` is "Student A added." (or "Student A added for this session." for a log whose writes fail), and the router is asked to navigate to `{ name: 'skills', studentId: <new id> }`.
- [ ] SkillsScreen: the `h1` is "Skills for Student A". There is a link "Back to Student A" to `#/students/<id>`. The four inputs, labelled "Skill 1"–"Skill 4", hold the student's skills, with blanks for unused slots. Each input has `list="suggested-skills"` and `maxlength="40"`. A `datalist#suggested-skills` holds the eight suggestions. The intro sentence and the storage status text are present.
- [ ] SkillsScreen: the status line is empty on first render. Submitting the form calls `notices.clear()`.
- [ ] App notices: after adding "Student A", the Skills screen shows a success banner (`role="status"`) reading "Student A added." with a "Dismiss" button. Dismiss removes it. Without dismissing, navigating on (for example the back link to the Student page) removes it. Saving skills removes it and shows the save message in the status line.
- [ ] SkillsScreen save: fields `['', 'Step away', '', 'Ask for help']` → the status reads "Skill labels saved for Student A.", the stored skills are `['Step away', 'Ask for help']` and the inputs read `['Step away', 'Ask for help', '', '']`. All blank → "Enter at least one skill." and the skills are unchanged. A case-insensitive duplicate → "Give each skill a different name." and the skills are unchanged. With writes failing → "Skill labels updated for this session.".
- [ ] App: `#/students/<id>/skills` renders the Skills screen with `document.title` "Skills for <label> – Safe Hands Log". `#/students/<missing>/skills` shows home with `location.hash` `#/`. The Student page has a "Skills" link to `#/students/<id>/skills`.
- [ ] App flow: adding "Student A" from home lands on `#/students/<id>/skills` with "Student A added.". Going Back from there without saving leaves the student's skills equal to the four defaults.
- [ ] E2E (built file, `file://`, the network guard records nothing), at 390 and 1280:
  - The empty home "Add your first student" opens the dialog: `checkScreen(page, 'add-student-dialog', width)`.
  - A duplicate label shows "Enter a different student label.".
  - Adding "Student A" lands on the skills hash with "Student A added." and the defaults in the fields: `checkScreen(page, 'skills', width)`.
  - Saving edited skills shows "Skill labels saved for Student A." and survives a reload.
  - Skills is reached from a seeded row's "More" menu and from the Student page's "Skills" link.
  - Both screens report zero axe violations, no horizontal scroll and no target under 44×44.
- [ ] `pnpm type-check`, `pnpm lint`, `pnpm test`, `pnpm build` and `pnpm test:e2e` all pass.

---

## Tasks
- [ ] **Domain rules:** `student-label.ts` and `student-setup.ts` with their Node tests, then `StudentLog.setSkills` with tests in `student-log.test.ts` (saved, kept-for-session, not-found, throws on invalid, episodes keep their wording, reload round trip). These must be fully tested before UI work.
- [ ] **Route and notices:** add the `skills` variant to `routes.ts`, with cases in `routes.test.ts` extending the existing describe blocks. Add `src/lib/screens/notice.svelte.ts` with a short test (`notice.svelte.test.ts`; runes need the `.svelte.test.ts` suffix to be compiled).
- [ ] **Add-student dialog and home wiring:** `AddStudentDialog.svelte` with a component test. In `StudentsScreen.svelte`, add the header "Add student" action, the `openAddStudent` body, the dialog, `onadded` (`notices.show` then navigate) and the new `notices` prop and the "Skills" row menu item. Extend `StudentsScreen.svelte.test.ts`.
- [ ] **Skills screen and routing:** `SkillsScreen.svelte` with a component test. Add the `skills` branch, the title and the unknown-id redirect in `App.svelte`. Fill `StudentScreen.svelte`'s management area with "Skills". Extend `App.svelte.test.ts` with the route, the redirect, the Student page link and the add→skills→Back flow.
- [ ] **E2E and docs:** `e2e/add-student-and-skills.e2e.ts` using `openApp`/`checkScreen`. Extend `e2e/support/app.ts` only if a helper is missing, for example a seeded-student fixture builder. Add the notices entry to `docs/ui.md`. Run the full gate.

---

## Considerations
- **`maxlength` counts before trimming.** A teacher can type 24 characters that include spaces. Trimming can only shorten the label, so the domain's too-long check only triggers for non-UI callers (restore).
- **Duplicate check uses `toLowerCase()`,** matching `StudentLog.labelTaken` and `parseStoredRecord`. Do not use `localeCompare` with sensitivity here: the two checks must agree, or the UI would accept labels the log refuses (or the reverse).
- **The race with another window.** `addStudent` can still refuse `label-in-use` after the pre-check passes. Map any refused outcome to the same field error. `id-in-use` is practically impossible with UUIDs. Treat it the same way rather than retrying.
- **Order matters on add.** Close the dialog (`open = false`), then navigate. Dialog restores focus to its opener, then STR-008's App moves focus to the new screen's `h1` after the route change. Navigating first could leave focus on a detached opener.
- **Notice clearing is App's job, keyed on route changes.** Screens only call `show` (before navigating) and, on the Skills screen, `clear` on submit. Screen component tests pass a fresh `createNotices()`, and App tests cover the one-screen lifetime. The rule's only blind spot: if the exact same text is shown again while it is still current across a route change, the repeat is treated as stale and cleared. No flow in this epic can do that, because labels are unique.
- **Don't reset fields on every snapshot.** The log notifies on every change, including other-window reloads. Key the field reset on `student.id` only. Otherwise a background update wipes the teacher's typing.
- **The status line holds validation errors too,** as in the original's single `#setup-status`. It is not a field error, because neither error belongs to one field. Keep it `role="status"`.
- **The "More" button now renders on every row.** STR-008's e2e for home-with-students will start including it in the axe and target-size checks. That is expected, not a regression.
- **No story numbers in code, tests or comments.** Name tests by behaviour, for example `describe('checkStudentLabel')`.
- **Shared files with STR-010/STR-011:** `StudentsScreen.svelte`, `StudentScreen.svelte`, `App.svelte`, `e2e/support/app.ts` and `docs/ui.md`. They are declared above so the executor serializes the stories.
