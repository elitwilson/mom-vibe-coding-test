# Design brief: how the app is organized and how it looks

The original version in `reference/` gets the substance right and the structure wrong. Everything a teacher can do — pick a student, add one, record an episode, review history, change skills, print a staff sheet, download data — competes for attention on one long page, mostly as collapsed sections stacked under the recording form, and the report lives in a separate file that has to be fed a download. Nothing tells the teacher where to start or where they are.

The rebuild keeps what the original does and reorganizes it around the way the work actually goes: **a teacher picks a student, then does something for that student.** This brief records the structural and visual decisions the project's owner made. It is the authority for organization, navigation, layout, and appearance. The original remains the authority for behavior, rules, and wording.

Where this brief is silent, do what a conventional, well-designed web app would do, consistent with what is decided here.

## Structure

The app is a set of distinct screens, each with one job. A teacher moves between them the way they would in any web app, and the browser's Back button works. (Navigation is hash-based or in-memory; the vision rules out URL-path routing.)

### Students — the home screen

The app opens on a list of students, shown as a table on a computer and as a list of rows on a phone.

- Each row shows the student's label and enough at a glance to be useful (for example, how many episodes are logged and when the last one was).
- Selecting a row opens that student.
- Each row offers the two things a teacher most often wants without opening the student first: **record an episode** and **open the report**.
- Each row also gives access to managing that student: their skills, the staff recording sheet, downloading their log, and deleting them.
- Adding a student happens here. So does restoring a student from a downloaded CSV file.
- With no students yet, the screen is not an empty table. It explains in a sentence what the app is for, offers one obvious action — add your first student — and a way to see the sample report from pretend data.

### Student — one student's page

Everything on this screen belongs to the student named at the top. There is no student switcher inside it; to work with another student, the teacher goes back to the list.

- The primary action is **record an episode**.
- The main content is a table of that student's saved episodes, newest first, each of which can be edited.
- A single episode can be deleted, with confirmation. The original cannot do this; a table of entries without it would be a trap for a mistaken entry.
- From here the teacher reaches the report, the student's skills, the staff recording sheet, and the CSV download for this student.

### Record an episode

Recording has its own screen for one student, reached from the list row or the student page.

- It asks the same three questions as the original, with the same choices: what was happening, what happened just before, and what the student did (hit, used a skill, or both, with the skill chosen from that student's skills).
- The rules carry over unchanged: the time is stamped when recording starts and can be changed for entries made later; an episode cannot be saved until it is complete; an unsaved episode is never lost silently, including by navigating away.
- The arrangement of the questions is free to change, within the vision's measure that an episode can be recorded on a phone in a few taps without scrolling.
- After saving, the teacher sees what was saved and can record another straight away or go back to the student.
- Editing a saved episode uses this same screen.

### Report

The report is the strongest part of the original and the part its author spent the most care on. Lean into it.

- The report is for one student and is built from that student's data on the device. A log recorded on another device reaches the report by being restored from its CSV file first.
- The printed report keeps the original's content, its order, and its wording: the summary and counts, the skills section before the patterns, the four charts with their plain-language captions, the optional teacher comments, and the optional appendix of individual entries. The teacher-only finding and the "what to try next week" suggestion stay on screen only.
- What is free to change is how the teacher gets to the report and the controls around it on screen: date range, the optional name, comments, and print options.
- It may be restyled to belong to the same product as the rest of the app, as long as it stays restrained and prints cleanly on letter paper.

### Skills, staff sheet, and data

These were collapsed sections under the recording form. Each is now reached from a student, and each is a focused screen or dialog of its own rather than a section of another screen:

- **Skills** — the one to four replacement skills the student is working on.
- **Staff recording sheet** — the printable page for that student, with the editable description of what counts as one episode.
- **Download and restore** — the CSV copy of the student's log. Restoring never overwrites a student's existing entries without the teacher explicitly confirming it.
- The app's statement about whether entries are being saved on this device is visible wherever a teacher is entering data, not tucked into a history section.

## Phone and computer

One app, responsive, with both treated as first-class. Recording is designed for a phone first but gets a real layout on a computer rather than a narrow column in the middle of a wide screen. The students list, the student page, and the report are comfortable on both. No screen is a shrunken or stretched version of the other form factor.

## Appearance

The app should look as though a designer worked on it.

- One visual identity across every screen. The original's two unrelated styles (green for the log, navy and cream for the report) become one.
- Keeping a green-leaning palette is fine; it is not required.
- Establish the identity once — colors, type scale, spacing, and the handful of shared components (buttons, form controls, tables, dialogs) — and build every screen from it. Screens are built by different agents at different times, and this is what keeps them from drifting apart.
- Calm and legible over decorative. The people using this are busy and often stressed, and the report is read by families.
- Fonts and icons must be inlined or come from the system; nothing is fetched.

## Words

- The unit a teacher records is an **episode**, everywhere. The original says "incident" in the log and "episode" in the report and guides; "episode" is the one its guides define.
- The product's name is **Safe Hands Log**, including in filenames the app produces. The original's "No-Hitting" filenames are retired.
- Otherwise the original's wording is kept wherever the text still fits the screen it now lives on.
