# Vision: Safe Hands Log

> A single HTML file a teacher keeps on their own device that turns in-the-moment notes about a student's hitting — and the skills the student used instead — into a strengths-first report a family or school team can act on.

---

## Problem Statement

When a student hits, the adults around them need to know when it happens, what came just before, and whether the student is starting to use a replacement skill instead. Teachers rarely have that picture. Recording has to happen in seconds, in the middle of recess or a lesson, often by whichever adult is covering; school devices are locked down, student data cannot go to an unapproved service, and many teachers are not comfortable installing or configuring software. So observations stay in memory or on scraps of paper, and meetings with families run on impressions rather than patterns.

A former special education teacher built a working answer to this as two hand-made HTML pages and four printed guides. It proves the idea and holds the domain expertise, but it is a prototype: two files that pass data to each other through a manual download, no tests, and no structure that would let it be maintained or extended safely. Its structure also works against the teacher: every task competes for attention on a single page. This project rebuilds it as a professionally engineered application that does everything the original does, reorganized so that a teacher chooses a student and then acts for that student.

---

## Product Positioning

Safe Hands Log is a local-only web application, delivered as one self-contained HTML file, for teachers who are tracking one or a few students working on not hitting. It records each episode in a few taps, counts successful skill use alongside hitting, and produces a plain-language report for families and school teams. It is the right solution over behavior-tracking platforms and spreadsheets because it needs no install, no account, no network and no IT approval to run, and because student data never leaves the teacher's device unless the teacher moves a file themselves. The original version (`No-Hitting-Log.html`, `No-Hitting-Report.html`, and the four PDF guides, all in `reference/`) is the reference for what the product does and says.

---

## Users & Personas

- **The teacher** — owns the log. Sets up students and the skills each is working on, records episodes on a phone as they happen or on a computer afterwards, and prepares the report before a meeting. Low comfort with technology: needs to be told where a downloaded file went and how to open it. Has seconds, not minutes, to record an episode.
- **Covering staff** — an aide, recess or lunch supervisor, or specialist who is with the student when the teacher is not. Does not use the app. Records on a printed sheet handed to them by the teacher, who enters the episodes later.
- **Families and the school team** — read the report, on paper or on the teacher's screen, at a meeting. Never operate the app. Need to understand it without training, and should come away knowing what the student is learning and where it is already working, not only how often they hit.

---

## Core Features

**Students and skills**
- Opens on a list of students; recording, history, the report, and setup are each reached by choosing a student
- Add, switch between, and delete students identified by a short label rather than a name
- One to four replacement skills per student, with suggested wording to pick from
- Saved episodes keep the skill wording they were recorded with when skills are later renamed or removed
- Deleting a student requires confirmation and offers a download of their log first

**Recording an episode**
- Choose what was happening (setting or activity), what happened just before, and what the student did: hit, used a skill, or both
- One entry covers a whole episode, however many times the student hit during it
- Time is stamped automatically when recording starts and can be changed for episodes entered later
- Edit a saved episode; clear an unsaved one
- An unsaved episode cannot be silently lost by switching students
- Per-student list of saved episodes

**Staff recording sheet**
- Printable one-page paper sheet for a chosen student with five episode rows, the same choices as the app, and that student's skills
- Editable description of what counts as one episode, saved per student

**Report**
- Built for one student over a chosen date range, from data on the device or from a CSV file brought from another device
- Counts of logged episodes: hit only, used a skill without hitting, hit and also tried a skill
- Skills section: what the student is working on, where and when each skill was recorded, and which skills have no recorded attempts
- Charts by day of week, time of day, setting, and what happened just before, each with a plain-language sentence stating what it shows and why it matters
- Table of setting combined with what happened just before; table of individual entries
- Teacher-only finding and a "what to try next week" suggestion derived from the recorded patterns, never included in what families receive
- Optional student first and last name entered at report time and not stored
- A sample report from pretend data, available before any real data exists

**Sharing the report**
- Print a family-facing report, with optional teacher comments and an optional appendix of individual entries
- Save the printable report as a standalone file for when printing from the browser fails

**Keeping data**
- Download a student's full log as a CSV file that opens in Excel
- Restore a student's log from a downloaded CSV file
- Tell the user plainly whether entries are being saved on this device, and what to do when they are not

**Guides**
- Quick Start, Teacher Guide, FAQ, and Illustrated Instructions, rewritten to match the rebuilt app

---

## Success Measures

- Everything a teacher could do with the original version, they can do with this one
- A teacher records an episode on a phone in a few taps, without scrolling, while supervising students
- A teacher who has never seen the app gets from the downloaded file to a first saved episode using only the Quick Start
- A family member reads the printed report and can say what skill the student is working on and where it has been used
- A teacher who loses their browser data gets their students back from the CSV files they downloaded
- The author of the original version uses the rebuilt one and finds nothing missing

---

## Explicit Non-Goals

- No server, hosting, or backend of any kind — the product is never a website a teacher visits
- No accounts, logins, or user management
- No cloud sync or automatic transfer between devices; files move only when the teacher moves them
- No network requests at runtime, for any purpose
- No analytics, telemetry, or error reporting
- No tracking of behaviors other than hitting; this is not a general behavior tracker
- No installed application, browser extension, or app-store distribution
- No student-facing or family-facing interface; only the teacher operates the app
- No clinical or diagnostic claims; suggestions are prompts for a teacher's judgment, not prescriptions

---

## Product Constraints

- **One file.** The shipped application is a single self-contained, minified HTML file that works when opened directly from a folder (`file://`). All script, style, and assets are inlined. No code splitting, lazy loading, service worker, or URL-path routing.
- **Works offline, always.** Nothing is fetched at runtime, including fonts and images.
- **Student data stays on the device.** It leaves only as a file the teacher explicitly downloads.
- **Student names stay out of stored data and filenames.** Students are identified by a teacher-chosen label; a real name appears only if typed into a report at the moment of sharing.
- **Browser storage is treated as losable.** The app makes a best effort to keep data, reports honestly when it cannot, and treats the downloaded CSV as the durable copy. A CSV the app produced must restore completely.
- **CSV files are safe to open in a spreadsheet.** Text a teacher typed cannot execute as a formula.
- **Phone and computer are both first-class.** Every screen is designed for both. Recording is usable one-handed on a phone; the report prints cleanly on letter paper.
- **One product, one look.** Every screen shares a single visual identity and reads as professionally designed.
- **Runs in the current default browsers** on Windows, macOS, Chromebooks, iPhone, and Android phones.
- **Usable by keyboard and screen reader**, with touch targets large enough to hit while standing in a hallway.
- **Written for a reader with low technical comfort.** No jargon, no unexplained file-system concepts, no error text that assumes the user knows what went wrong.
- **The original's substance, a new structure.** How the app is organized and how it looks are decided in `docs/design-brief.md`, not copied from the original. Text that teachers and families read is carried over from the original version and changed only where the app's reorganization requires it. Its meaning does not change: what counts as an episode, crediting skill use even when hitting also occurred, and the rules behind each finding and suggestion.
- **No compatibility with the original's data.** The original is not in use; its stored data and CSV format need not be read.

---

## Tech Stack

- TypeScript
- Svelte 5, as a plain Svelte application — not SvelteKit
- Tailwind CSS
- Vite, building to a single inlined HTML file
- Vitest
- pnpm
