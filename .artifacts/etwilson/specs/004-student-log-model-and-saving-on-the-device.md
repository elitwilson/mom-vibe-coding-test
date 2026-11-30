---
number: 004
story: STR-004
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - src/lib/domain/model.ts
  - src/lib/domain/model.test.ts
  - src/lib/domain/id.ts
  - src/lib/domain/id.test.ts
  - src/lib/domain/storage.ts
  - src/lib/domain/storage.test.ts
  - src/lib/domain/student-log.ts
  - src/lib/domain/student-log.test.ts
  - src/lib/domain/testing/memory-store.ts
  - src/lib/domain/example.ts
  - src/lib/domain/example.test.ts
  - tests/layering-rule.test.ts
  - CLAUDE.md
---

# Feature: Student log model and saving on the device

## Summary
Defines the stored data model (a versioned record holding students and their episodes) and keeps it in the browser's `localStorage` between sessions. A `StudentLog` object loads the record on start, holds it in memory, and applies every change through one commit step: the change is saved synchronously, kept on success, and on failure is either kept for the session only (non-destructive) or rolled back and refused (destructive). When stored data cannot be read (or has a newer schema version), the log is session-only for the whole session and never writes to storage, so data it could not parse is never overwritten. When a write throws, that save fails and the log shows session-only, but, as in the original, later saves try again; a later successful save writes the whole in-memory record and returns the log to saving mode. Only the two operations restore needs are built: add a student and replace a student. A best-effort `navigator.storage.persist()` request is made on start. There is no UI in this story; the outcome is proven by unit and integration tests in Node.

---

## Requirements
- A fresh log over empty storage has no students and is in saving mode.
- Data saved by one log is read back exactly by a new log built over the same storage.
- The saved record carries `schemaVersion: 1`.
- Stored data that is not valid JSON, has the wrong shape, or has a schema version newer than 1 puts the log into session-only mode; the stored text is never changed for the rest of that log's life, whatever changes are made.
- If reading storage throws, or the browser's storage object cannot be obtained at all, the log starts in session-only mode with no students.
- A write that throws makes that save report failure and switches the log to session-only mode.
- After a write failure (but not after a read failure), every later change still attempts a save; when one succeeds the whole in-memory record is written, including changes kept for the session earlier, and the mode returns to `saving`.
- Adding a student whose save succeeds keeps the student and reports `saved`.
- Adding a student whose save fails (or after a read failure, when no save is attempted) keeps the student in memory and reports `kept-for-session`.
- Adding a student whose label equals an existing label ignoring case, or whose id equals an existing id, changes nothing, writes nothing, and is refused with a reason.
- Replacing a student (matched by id) whose save succeeds swaps in the new student at the same position in the list and reports `saved`.
- Replacing a student whose save fails (or after a read failure, when no save is attempted) leaves in-memory data exactly as it was and is refused with reason `save-failed`.
- Replacing with an id that is not stored, or with a label that clashes (ignoring case) with a *different* student, is refused and changes nothing.
- Generated ids are unique across many calls and generation works when `crypto.randomUUID` is absent.
- Start-up succeeds, without an unhandled rejection, whether `navigator.storage.persist` is missing, resolves `false`, or rejects.
- The setting and "just before" constants hold the original's codes and wording exactly, in the original log's order.

---

## Scope

### In Scope
- Model types, schema version, domain constants, default episode description, and a strict shape validator for the stored record (`model.ts`)
- Id generator with a `getRandomValues` fallback (`id.ts`)
- `localStorage` storage adapter: key, load, synchronous save, browser-storage access guard, persistence request (`storage.ts`)
- `StudentLog`: in-memory state, mode, the commit step, `addStudent`, `replaceStudent`, and an `openStudentLog` start-up function (`student-log.ts`)
- In-memory `KeyValueStore` fake for tests that can be told to throw on read or write (`testing/memory-store.ts`)
- Deleting `example.ts` and `example.test.ts`; updating the probe import text in `tests/layering-rule.test.ts` so it no longer names the deleted module
- Updating the CLAUDE.md layering paragraph only if it mentions `example.ts` (it currently does not; leave it untouched otherwise)

### Out of Scope
- Every other operation (rename, set skills, add/edit/delete episode, delete student, edit description)
- Subscribable status, the cross-window `storage` event, reload, and the status component (STR-005)
- CSV export/import and restore outcomes (STR-006)
- Schema migrations (only version 1 exists)
- Any screen, `App.svelte` or `main.ts` change — nothing calls `openStudentLog` from the app yet

---

## Technical Approach

- **Entry points / interfaces:** `openStudentLog()` in `src/lib/domain/student-log.ts` is what the app will call on start (from a later theme). Tests construct `StudentLog` directly over a `createLogStorage(fakeStore)`.

- **Key modules:**
  - `src/lib/domain/model.ts` — types, constants, `parseStoredRecord`, `isStudent`, `isLocalDateTime`. Pure, no I/O.
  - `src/lib/domain/id.ts` — `createId`.
  - `src/lib/domain/storage.ts` — `KeyValueStore`, `STORAGE_KEY`, `LogStorage`, `createLogStorage`, `getBrowserStorage`, `requestPersistentStorage`.
  - `src/lib/domain/student-log.ts` — `StudentLog`, `CommitResult`, `openStudentLog`.
  - `src/lib/domain/testing/memory-store.ts` — `MemoryStore` fake (test support; not imported by production code).

- **Data model (`model.ts`) — exposed contract, exact:**
  ```ts
  export const SCHEMA_VERSION = 1;

  export type SettingCode =
    | 'arrival' | 'whole' | 'independent' | 'small' | 'partner'
    | 'transition' | 'centers' | 'recess' | 'lunch';
  export type JustBeforeCode = 'T' | 'W' | 'L' | 'P' | 'O' | 'U' | 'D';

  /** Codes in the original log's order. */
  export const SETTING_CODES: readonly SettingCode[];
  export const JUST_BEFORE_CODES: readonly JustBeforeCode[];
  /** The original's wording, keyed by code. */
  export const SETTING_LABELS: Readonly<Record<SettingCode, string>>;
  export const JUST_BEFORE_LABELS: Readonly<Record<JustBeforeCode, string>>;

  export const DEFAULT_EPISODE_DESCRIPTION: string;
  export const MAX_SKILLS = 4;

  /** Local wall-clock date and time, no time zone: 'YYYY-MM-DDTHH:MM'. */
  export type LocalDateTime = string;

  export interface Episode {
    id: string;
    setting: SettingCode;
    justBefore: JustBeforeCode;
    hit: boolean;
    /** Skill wording as recorded at the time; '' when no skill was used. */
    skill: string;
    localDateTime: LocalDateTime;
  }

  export interface Student {
    id: string;
    label: string;
    /** One to four skill names. */
    skills: string[];
    episodeDescription: string;
    episodes: Episode[];
  }

  export interface StoredRecord {
    schemaVersion: typeof SCHEMA_VERSION;
    students: Student[];
  }

  /** 'YYYY-MM-DDTHH:MM' naming a real calendar date and a time 00:00–23:59. */
  export function isLocalDateTime(value: unknown): value is LocalDateTime;
  /** Structural check of one student (types, codes, 1–4 string skills, valid episodes). */
  export function isStudent(value: unknown): value is Student;
  /**
   * Validates parsed JSON as a StoredRecord.
   * 'newer-version' when schemaVersion is an integer > SCHEMA_VERSION;
   * 'invalid' for any other mismatch, including duplicate student ids,
   * labels that clash ignoring case, or duplicate episode ids within a student.
   */
  export function parseStoredRecord(
    value: unknown,
  ): { ok: true; record: StoredRecord } | { ok: false; reason: 'invalid' | 'newer-version' };
  ```
  Exact constant values (from `reference/No-Hitting-Log.html`, in this order):
  - `SETTING_LABELS`: arrival "Arrival", whole "Whole-group instruction", independent "Independent work", small "Small group", partner "Partner / group work", transition "Hallway / transition", centers "Centers / free play", recess "Recess", lunch "Lunch".
  - `JUST_BEFORE_LABELS`: T "Peer took an item", W "Waiting for a turn", L "Lost a game or turn", P "Peer teased, bumped or crowded", O "Other peer interaction", U "Unknown", D "Adult gave a direction or correction".
  - `DEFAULT_EPISODE_DESCRIPTION`: "Record hitting or skill use during a difficult moment. Use one row for the whole situation, even if the student hits more than once. Start a new row when that situation ends and another begins."

  `isStudent` and `isLocalDateTime` are exported so STR-006's CSV import can reuse the same structural rules rather than duplicate them. `isStudent` does **not** check cross-student rules (label/id uniqueness); those belong to `parseStoredRecord` and to `StudentLog`.

- **Id generator (`id.ts`) — exposed contract:**
  ```ts
  export type IdCrypto = Pick<Crypto, 'getRandomValues'> & { randomUUID?: () => string };
  /** RFC 4122 v4 UUID string. Uses randomUUID when it is a function, else getRandomValues. */
  export function createId(cryptoImpl?: IdCrypto): string; // defaults to globalThis.crypto
  ```
  The fallback fills 16 random bytes, sets the version nibble (`0x40`) and variant bits (`0x80`), and formats as lowercase 8-4-4-4-12 hex.

- **Storage adapter (`storage.ts`) — exposed contract:**
  ```ts
  /** The subset of the Web Storage API used here; window.localStorage satisfies it. */
  export interface KeyValueStore {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
  }
  export const STORAGE_KEY = 'safe-hands-log';

  export type LoadResult =
    | { ok: true; record: StoredRecord }          // includes the empty-storage case
    | { ok: false; reason: 'unavailable' | 'unreadable' | 'invalid' | 'newer-version' };

  export interface LogStorage {
    /** Never writes. Empty storage (getItem → null) is ok with an empty record. */
    load(): LoadResult;
    /** Writes JSON.stringify(record) under STORAGE_KEY. Returns false (never throws) if setItem throws or no store exists. */
    save(record: StoredRecord): boolean;
  }

  /** store null = storage unavailable: load() → {ok:false, reason:'unavailable'}, save() → false. */
  export function createLogStorage(store: KeyValueStore | null): LogStorage;
  /** globalThis.localStorage, or null if absent or if accessing it throws (storage disabled). */
  export function getBrowserStorage(): KeyValueStore | null;
  /** Best-effort persist(). Resolves true only if granted; resolves false (never rejects) when missing, refused or rejected. */
  export function requestPersistentStorage(
    storageManager?: { persist?: () => Promise<boolean> },
  ): Promise<boolean>; // defaults to globalThis.navigator?.storage
  ```
  `load()` reasons: `getItem` throws → `'unreadable'`; `JSON.parse` throws → `'unreadable'`; shape → `parseStoredRecord`'s reason.

- **The log and commit step (`student-log.ts`) — exposed contract:**
  ```ts
  export type StorageMode = 'saving' | 'session-only';

  export type CommitResult =
    | { outcome: 'saved' }
    | { outcome: 'kept-for-session' }  // non-destructive change applied in memory only
    | { outcome: 'refused'; reason: 'save-failed' | 'label-in-use' | 'id-in-use' | 'student-not-found' };

  export class StudentLog {
    constructor(storage: LogStorage);          // calls storage.load() once
    get mode(): StorageMode;
    get students(): readonly Student[];
    /** Non-destructive. Refused 'label-in-use' / 'id-in-use' before any save. */
    addStudent(student: Student): CommitResult;
    /** Destructive. Matches by id; refused 'student-not-found' / 'label-in-use' before any save. */
    replaceStudent(student: Student): CommitResult;
  }

  /** Start-up: builds a log over getBrowserStorage() (or the given store) and fires requestPersistentStorage without awaiting it. */
  export function openStudentLog(options?: {
    store?: KeyValueStore | null;
    storageManager?: { persist?: () => Promise<boolean> };
  }): StudentLog;
  ```
  Commit step (private method, e.g. `commit(next: Student[], kind: 'non-destructive' | 'destructive')`):
  1. If the log is *read-locked* (a private flag set at construction when `load()` returned `ok: false` for any reason), do not call `storage.save`; treat as a failed save. Read-locked never clears during the log's life.
  2. Otherwise call `storage.save({ schemaVersion: SCHEMA_VERSION, students: next })` — always, even if the previous save failed. If it returns false, set mode to `session-only`.
  3. Success → replace the in-memory list with `next`, set mode to `saving`, return `saved`.
  4. Failure, non-destructive → replace the in-memory list with `next`, return `kept-for-session`.
  5. Failure, destructive → leave the in-memory list untouched, return `refused` / `save-failed`.

  The in-memory list is never mutated in place: each change builds a new array, so rollback is "don't assign." Students passed in are stored as `structuredClone` copies so a caller mutating its object afterwards cannot change stored state.

- **Key design decisions:**
  - **Separate adapter and log.** `LogStorage` is the "one storage interface" the epic names; `StudentLog` owns state and policy. STR-005 adds subscription and cross-window reload to `StudentLog` (mode changes go through one private setter, so a notify call has one place to live) and can reuse `LogStorage.load()` for reload.
  - **A read failure is sticky; a write failure is not.** As in the original (`persistRecords` checks only `readFailed`), a failed write does not stop later saves from trying again. The in-memory record is the whole state, so the next successful save writes everything, including changes kept for the session in the meantime. Only an unreadable, unavailable or newer-schema read locks out writing for the session, because only then could a write overwrite data the app did not understand. `mode` is `session-only` in both cases; the private read-locked flag is what tells them apart.
  - **After a read failure every destructive change is refused**, matching the original, where deleting a student after a failed read was refused because `persistRecords` returned false. After a write failure, a destructive change attempts its save and is applied if that save succeeds.
  - **Load validation is strict and whole-record.** Any malformed student, unknown code, bad date, skills count outside 1–4, or duplicate id/label makes the whole record unreadable, so the app never saves over data it only partly understood.
  - **Minute-precision local time** (`'YYYY-MM-DDTHH:MM'`). The original stored seconds, but its entry form only ever set minutes; the rebuild's CSV Date and Time columns are derived by splitting on `T`. STR-006 relies on this format.
  - **Storage key** `'safe-hands-log'`, unversioned; the version lives in the record.
  - **Test fake, not jsdom.** `MemoryStore implements KeyValueStore` with `failReads` / `failWrites` flags and a readable `raw(key)` so tests can assert stored bytes are unchanged. Domain tests stay in the Node `unit` project.

---

## Success Criteria
- [ ] Integration test: a log saves via `addStudent` and `replaceStudent` over a `MemoryStore`; a new `StudentLog(createLogStorage(sameStore))` has `students` deep-equal to the first log's, and mode `saving`.
- [ ] A log over an empty `MemoryStore` has `students` equal to `[]` and mode `'saving'`, and loading wrote nothing (`raw(STORAGE_KEY)` is still `null`).
- [ ] For each of: stored text `'{not json'`; `JSON.stringify({ schemaVersion: 1, students: 'x' })`; `JSON.stringify({ schemaVersion: 2, students: [] })` — the log's mode is `'session-only'`, and after a successful-looking `addStudent` the store's raw text under `STORAGE_KEY` is byte-identical to what was there before.
- [ ] A store whose `getItem` throws, and `createLogStorage(null)`, each give mode `'session-only'` and no students.
- [ ] With `failWrites` on, `addStudent` returns `{ outcome: 'kept-for-session' }`, the student is in `students`, and mode is `'session-only'`; after turning `failWrites` off, a further `addStudent` returns `{ outcome: 'saved' }`, mode is back to `'saving'`, and a new log over the same store reads back both students (the one kept for the session and the new one).
- [ ] After a write failure, turning `failWrites` off and calling `replaceStudent` returns `{ outcome: 'saved' }` (destructive changes are not locked out by a write failure).
- [ ] After a read failure (e.g. stored text `'{not json'`), `replaceStudent` on a student added this session returns `{ outcome: 'refused', reason: 'save-failed' }` and nothing is written.
- [ ] With `failWrites` on, `replaceStudent` returns `{ outcome: 'refused', reason: 'save-failed' }` and `students` deep-equals its value before the call.
- [ ] `addStudent` with label `'ab'` when `'AB'` exists returns `{ outcome: 'refused', reason: 'label-in-use' }` and nothing is written; same for a duplicate id with reason `'id-in-use'`.
- [ ] `replaceStudent` with an unknown id returns `reason: 'student-not-found'`; with a label clashing (ignoring case) with another student returns `reason: 'label-in-use'`; replacing a student with its own label in different case succeeds.
- [ ] A successful `replaceStudent` keeps the student at its original index.
- [ ] The raw stored JSON parses to an object whose `schemaVersion` is `1`.
- [ ] `parseStoredRecord` rejects with `'invalid'`: an unknown setting code, an unknown just-before code, zero skills, five skills, a bad `localDateTime` (`'2026-02-30T10:00'`, `'2026-01-01T24:00'`, `'2026-01-01 10:00'`), duplicate student ids, labels `'Ab'`/`'aB'`; and with `'newer-version'` for `schemaVersion: 2`.
- [ ] `createId` returns 1,000 distinct values matching `/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/`, both with the real `crypto` and with an object exposing only `getRandomValues`.
- [ ] `requestPersistentStorage` resolves (does not reject) for: `undefined`, `{}`, `{ persist: async () => false }`, `{ persist: () => Promise.reject(new Error('x')) }`; `openStudentLog` with each of these returns a working log and calls `persist` when present.
- [ ] `SETTING_CODES` equals `['arrival','whole','independent','small','partner','transition','centers','recess','lunch']`; `JUST_BEFORE_CODES` equals `['T','W','L','P','O','U','D']`; labels and `DEFAULT_EPISODE_DESCRIPTION` equal the exact strings listed under Technical Approach.
- [ ] `src/lib/domain/example.ts` and `example.test.ts` are deleted; `pnpm type-check`, `pnpm lint` and `pnpm test` pass.

---

## Tasks

- [ ] **Model, constants and validation:** Create `src/lib/domain/model.ts` with the types, constants, `isLocalDateTime`, `isStudent`, `parseStoredRecord`, and `model.test.ts`. One test asserting the constant values exactly is enough; spend the rest on validator rejections and one valid round trip. Delete `example.ts` / `example.test.ts` here and change the probe import text in `tests/layering-rule.test.ts` (e.g. `'./model'`). Fully tested before the next task.
- [ ] **Id generator:** `src/lib/domain/id.ts` + `id.test.ts` covering uniqueness/format with real `crypto` and with a `getRandomValues`-only object.
- [ ] **Storage adapter and test fake:** `src/lib/domain/testing/memory-store.ts` (`MemoryStore` with `failReads`, `failWrites`, `raw(key)`, and a way to seed raw text), `src/lib/domain/storage.ts`, `storage.test.ts` covering each `load()` reason, save success/failure, `null` store, and `requestPersistentStorage`'s four cases. `getBrowserStorage` needs one test: in Node (no `localStorage` global, or a getter that throws via `vi.stubGlobal`) it returns null rather than throwing.
- [ ] **StudentLog and commit step:** `src/lib/domain/student-log.ts` + `student-log.test.ts` covering the mode rules, add/replace outcomes, rollback, never-writes-after-read-failure, retry-and-recover-after-write-failure, and `openStudentLog`. Include the save → new instance → deep-equal integration test here.
- [ ] **Gate:** run `pnpm type-check`, `pnpm lint`, `pnpm test`.

---

## Considerations
- `structuredClone` exists in Node 24 and every target browser; no polyfill needed.
- Accessing `window.localStorage` itself can throw a `SecurityError` when storage is disabled — that is why `getBrowserStorage` wraps the access, not just `getItem`.
- Node 24 may define a `localStorage` global (experimental Web Storage, warns or is undefined without `--localstorage-file`). Domain tests must always pass a `MemoryStore` explicitly and never rely on the global; the `getBrowserStorage` test should stub the global rather than depend on Node's default.
- An unawaited `persist()` rejection must be caught inside `requestPersistentStorage`, otherwise Vitest reports an unhandled rejection and fails the run — that is the observable proof for the "rejects" case.
- `Object.keys` order on the label records matches insertion order, but expose `SETTING_CODES` / `JUST_BEFORE_CODES` arrays anyway so callers don't depend on object key order.
- `isStudent` validates only shape. A label being non-empty after trimming and skill names being distinct are screen-level rules not enforced here, except: label must be a non-empty string, and skills must be 1–4 strings.
- Don't write a test that `JSON.stringify` round-trips or that `structuredClone` copies; test the log's observable behavior.
- Test names describe behavior (e.g. "keeps an added student for the session when the save fails"), never story or spec numbers.
