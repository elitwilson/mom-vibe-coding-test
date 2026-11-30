---
id: STR-009
title: Adding a student and editing skills
epic: EPIC-003
status: specced
priority: high
created: 2026-11-30
---

## Goal

Let a teacher add a student from the students list and set the one to four replacement skills that student is working on. The rules, defaults, suggested wording, and messages are the original's. Adding takes the teacher straight to the new student's skills, because the default skills are generic.

---

## Scope

### In
- **Add-student dialog** on the home screen.
  - Opened from an "Add student" action. With no students, it opens from the empty state's "Add your first student".
  - It has one label field.
  - It applies the original's label rules and wording.
- **Default skills.** The new student is created with a new stable id, the original's four default skills, the default episode description, and no episodes. It is saved through `StudentLog.addStudent`.
- **After adding,** the teacher goes to the new student's Skills screen with the defaults filled in. The add-result message is shown there.
- **Skills screen** for one student (`#/students/<id>/skills`):
  - a page header with the student's label and a back link to the Student page
  - four skill fields with the original's suggested wording to choose from, while still allowing free text
  - validation and the original's save wording
  - saving through `StudentLog.replaceStudent`
  - EPIC-002's storage status
- **Ways to reach Skills:**
  - a "Skills" item in the student row's "More" menu
  - a Skills action in the Student page's management area
- **E2E coverage:** screenshots and an axe check of the add dialog and the Skills screen at both widths.

### Out
- Renaming a student's label. The original cannot do it.
- Editing the episode description (the staff-sheet theme)
- A leave-guard on the Skills screen. The original does not guard skill edits.
- Download, restore, and delete (STR-010, STR-011)

---

## Acceptance Criteria

- [ ] **Label rules.** Adding a student trims the label.
  - A label is required and limited to 24 characters.
  - An empty label, or one that matches an existing label ignoring case, is refused with "Enter a different student label." and nothing is added.
- [ ] **What a new student contains.** Adding a valid label creates a student with:
  - skills "Use words", "Take deep breaths", "Walk away", "Ask for help"
  - the default episode description
  - no episodes
- [ ] **After adding.** The app navigates to `#/students/<new id>/skills`, which shows "<label> added." when saved, or "<label> added for this session." when storage is not saving.
- [ ] **Leaving the Skills screen.** Going back from that Skills screen without saving leaves the four default skills on the student.
- [ ] **Skills screen layout.**
  - It shows four skill fields filled with the student's current skills, with unused fields blank.
  - Each field offers the suggestions "Ask for help", "Ask for a turn", "Ask for a break", "Say “Please stop”", "Say “I need space”", "Step away", "Take three slow breaths", "Show a help or break card", and also accepts any text.
- [ ] **Saving skills.**
  - Values are trimmed and blanks are ignored.
  - With no skills, the message is "Enter at least one skill." and nothing is saved.
  - With two skills of the same name ignoring case, the message is "Give each skill a different name." and nothing is saved.
- [ ] **Save results.**
  - A valid save stores the skills in the order entered.
  - The message is "Skill labels saved for <label>." or, in session-only mode, "Skill labels updated for this session."
  - The fields re-show the saved list compacted (blanks moved to the end).
- [ ] **Saved episodes keep their wording.** A saved episode recorded with a skill that is later renamed or removed still shows its original skill wording in the stored data.
- [ ] **Reaching Skills.** Skills can be reached from the row's "More" menu and from the Student page.
- [ ] **Storage status.** The Skills screen and the home screen show EPIC-002's storage status.
- [ ] **Accessibility.** The add dialog and the Skills screen pass the axe check at 390px and 1280px, and screenshots are saved.

---

## Context & Decisions

- **Behaviour comes from the original** (`reference/No-Hitting-Log.html`):
  - add-student handler (label rules, the "Enter a different student label." message, "added" / "added for this session")
  - `defaultSkills`
  - the `suggested-skills` datalist
  - the skill-setup submit handler (validation messages, save wording)
- **Landing on Skills after adding** was decided by the lead.
  - The defaults are generic, and the original's download note speaks of skills "you've saved".
  - Back or Escape from that screen keeps the defaults. Nothing is undone.
- **The 24-character limit** is the original's `maxlength` on the label field.
- **A `<datalist>` gives suggestions while allowing free text,** as the original does. An alternative with the same behaviour is fine if it passes axe and works on iOS and Android.
- **"Teaching skills saved" is gone.** The original's `teachingSkillsSaved` flag was dropped in EPIC-002, because skills are always saved explicitly.
- **Episode description.** `DEFAULT_EPISODE_DESCRIPTION` and `MAX_SKILLS` are in `src/lib/domain/model.ts`. The default episode description is not shown or edited in this story.
- **Domain logic stays in `src/lib/domain/`** under the layering rule:
  - building a new student with defaults
  - normalizing and validating skill input

  It is unit tested without a DOM.

---

## Dependencies

- **Depends on:** STR-007 (dialog, text field, page header), STR-008 (router, home screen, empty state action, row "More" menu, Student page management area, e2e harness)
- **Blocks:** none

---

## Notes

- **Shared files with STR-010 and STR-011.** This story, STR-010, and STR-011 all add to the student row's "More" menu and to the Student page's management area. Declare those files in the spec's scope files so the executor serializes the stories where they overlap.
- **Ids.** `src/lib/domain/id.ts` generates stable ids.
- **Labels are checked twice.** `StudentLog.addStudent` already refuses `label-in-use`, so the UI rule is a friendly pre-check, not the only guard.
