import { connectToOtherWindows } from './other-windows';
import { SCHEMA_VERSION, isEpisode, type Episode, type Student } from './model';
import { episodeDescriptionOrDefault } from './staff-sheet';
import { checkSkills } from './student-setup';
import {
  createLogStorage,
  getBrowserStorage,
  requestPersistentStorage,
  type KeyValueStore,
  type LogStorage,
} from './storage';

export type StorageMode = 'saving' | 'session-only';

export type CommitResult =
  | { outcome: 'saved' }
  | { outcome: 'kept-for-session' }
  | {
      outcome: 'refused';
      reason:
        'save-failed' | 'label-in-use' | 'id-in-use' | 'student-not-found' | 'episode-not-found';
    };

export interface LogSnapshot {
  readonly students: readonly Student[];
  readonly mode: StorageMode;
  readonly updatedFromAnotherWindow: boolean;
}
export type LogListener = (snapshot: LogSnapshot) => void;
export type Unsubscribe = () => void;

export class StudentLog {
  private readonly storage: LogStorage;
  private list: Student[];
  private currentMode: StorageMode;
  // Set when stored data could not be read; never cleared, so a write can
  // never overwrite data the app did not understand.
  private readLocked: boolean;
  private updatedFlag = false;
  private readonly listeners = new Set<LogListener>();

  constructor(storage: LogStorage) {
    this.storage = storage;
    const loaded = storage.load();
    this.readLocked = !loaded.ok;
    this.list = loaded.ok ? loaded.record.students : [];
    this.currentMode = loaded.ok ? 'saving' : 'session-only';
  }

  get mode(): StorageMode {
    return this.currentMode;
  }

  get students(): readonly Student[] {
    return this.list;
  }

  get updatedFromAnotherWindow(): boolean {
    return this.updatedFlag;
  }

  /** Calls listener immediately with the current snapshot, then after every state change. */
  subscribe(listener: LogListener): Unsubscribe {
    this.listeners.add(listener);
    listener(this.snapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Sets updatedFromAnotherWindow to false; notifies only if it was true. */
  clearUpdatedFromAnotherWindow(): void {
    if (!this.updatedFlag) return;
    this.updatedFlag = false;
    this.notify();
  }

  /**
   * Another window saved. Does nothing in session-only mode (this window may hold
   * changes kept only in memory). Otherwise adopts what storage now holds; data that
   * cannot be read keeps the students and locks writing as for an unreadable start-up.
   */
  reloadFromOtherWindow(): void {
    if (this.currentMode === 'session-only') return;
    const loaded = this.storage.load();
    if (loaded.ok) {
      this.list = loaded.record.students;
      this.updatedFlag = true;
      this.notify();
      return;
    }
    this.readLocked = true;
    this.setMode('session-only');
  }

  private snapshot(): LogSnapshot {
    return {
      students: this.list,
      mode: this.currentMode,
      updatedFromAnotherWindow: this.updatedFlag,
    };
  }

  private notify(): void {
    const snapshot = this.snapshot();
    for (const listener of [...this.listeners]) {
      // A listener removed by an earlier listener during this pass is not called.
      if (this.listeners.has(listener)) listener(snapshot);
    }
  }

  /** Single place the mode changes; notifies when it actually changes. Returns whether it changed. */
  private setMode(mode: StorageMode): boolean {
    if (this.currentMode === mode) return false;
    this.currentMode = mode;
    this.notify();
    return true;
  }

  /** Non-destructive. Refused 'label-in-use' / 'id-in-use' before any save. */
  addStudent(student: Student): CommitResult {
    const copy = structuredClone(student);
    if (this.list.some((s) => s.id === copy.id)) return { outcome: 'refused', reason: 'id-in-use' };
    if (this.labelTaken(copy.label, undefined))
      return { outcome: 'refused', reason: 'label-in-use' };
    return this.commit([...this.list, copy], 'non-destructive');
  }

  /** Destructive. Matches by id; refused 'student-not-found' / 'label-in-use' before any save. */
  replaceStudent(student: Student): CommitResult {
    const copy = structuredClone(student);
    const index = this.list.findIndex((s) => s.id === copy.id);
    if (index === -1) return { outcome: 'refused', reason: 'student-not-found' };
    if (this.labelTaken(copy.label, copy.id)) return { outcome: 'refused', reason: 'label-in-use' };
    const next = this.list.map((s, i) => (i === index ? copy : s));
    return this.commit(next, 'destructive');
  }

  /** Destructive. Refused 'student-not-found' before any save; refused 'save-failed' leaves memory unchanged. */
  removeStudent(id: string): CommitResult {
    if (!this.list.some((s) => s.id === id))
      return { outcome: 'refused', reason: 'student-not-found' };
    return this.commit(
      this.list.filter((s) => s.id !== id),
      'destructive',
    );
  }

  /**
   * Non-destructive: a skills edit loses no recorded data, since episodes keep their wording.
   * Refused 'student-not-found' before any save. Throws RangeError when checkSkills refuses,
   * so an unloadable record is never written.
   */
  setSkills(studentId: string, skills: readonly string[]): CommitResult {
    const check = checkSkills(skills);
    if (!check.ok) throw new RangeError(`Invalid skills: ${check.reason}`);
    const index = this.list.findIndex((s) => s.id === studentId);
    if (index === -1) return { outcome: 'refused', reason: 'student-not-found' };
    const next = this.list.map((s, i) => (i === index ? { ...s, skills: check.skills } : s));
    return this.commit(next, 'non-destructive');
  }

  /**
   * Non-destructive. Stores the trimmed description, or the default when nothing is left.
   * Accepts any length: a restored log may carry a description longer than the editor allows.
   * Refused 'student-not-found' before any save.
   */
  setEpisodeDescription(studentId: string, text: string): CommitResult {
    const index = this.list.findIndex((s) => s.id === studentId);
    if (index === -1) return { outcome: 'refused', reason: 'student-not-found' };
    const episodeDescription = episodeDescriptionOrDefault(text);
    const next = this.list.map((s, i) => (i === index ? { ...s, episodeDescription } : s));
    return this.commit(next, 'non-destructive');
  }

  /**
   * Non-destructive. Appends, so array order records entry order (as addStudent does; CSV
   * keeps it across a round trip). Throws RangeError for an episode that would not load back.
   */
  addEpisode(studentId: string, episode: Episode): CommitResult {
    const copy = this.checkedEpisode(episode);
    const index = this.list.findIndex((s) => s.id === studentId);
    if (index === -1) return { outcome: 'refused', reason: 'student-not-found' };
    if (this.list[index].episodes.some((e) => e.id === copy.id))
      return { outcome: 'refused', reason: 'id-in-use' };
    return this.commit(
      this.withEpisodes(index, [...this.list[index].episodes, copy]),
      'non-destructive',
    );
  }

  /** Non-destructive. Replaces in place by episode id. Throws RangeError for an unloadable episode. */
  updateEpisode(studentId: string, episode: Episode): CommitResult {
    const copy = this.checkedEpisode(episode);
    const index = this.list.findIndex((s) => s.id === studentId);
    if (index === -1) return { outcome: 'refused', reason: 'student-not-found' };
    const episodes = this.list[index].episodes;
    if (!episodes.some((e) => e.id === copy.id))
      return { outcome: 'refused', reason: 'episode-not-found' };
    return this.commit(
      this.withEpisodes(
        index,
        episodes.map((e) => (e.id === copy.id ? copy : e)),
      ),
      'non-destructive',
    );
  }

  /** Destructive. Refused 'student-not-found' / 'episode-not-found' before any save. */
  deleteEpisode(studentId: string, episodeId: string): CommitResult {
    const index = this.list.findIndex((s) => s.id === studentId);
    if (index === -1) return { outcome: 'refused', reason: 'student-not-found' };
    const episodes = this.list[index].episodes;
    if (!episodes.some((e) => e.id === episodeId))
      return { outcome: 'refused', reason: 'episode-not-found' };
    return this.commit(
      this.withEpisodes(
        index,
        episodes.filter((e) => e.id !== episodeId),
      ),
      'destructive',
    );
  }

  private checkedEpisode(episode: Episode): Episode {
    if (!isEpisode(episode)) throw new RangeError('Invalid episode');
    return structuredClone(episode);
  }

  private withEpisodes(index: number, episodes: Episode[]): Student[] {
    return this.list.map((s, i) => (i === index ? { ...s, episodes } : s));
  }

  private labelTaken(label: string, exceptId: string | undefined): boolean {
    const wanted = label.toLowerCase();
    return this.list.some((s) => s.id !== exceptId && s.label.toLowerCase() === wanted);
  }

  private commit(next: Student[], kind: 'non-destructive' | 'destructive'): CommitResult {
    // A write failure does not stop later saves from trying again; only a read failure does.
    const saved =
      !this.readLocked && this.storage.save({ schemaVersion: SCHEMA_VERSION, students: next });
    if (saved) {
      this.list = next;
      if (!this.setMode('saving')) this.notify();
      return { outcome: 'saved' };
    }
    if (kind === 'non-destructive') {
      this.list = next;
      if (!this.setMode('session-only')) this.notify();
      return { outcome: 'kept-for-session' };
    }
    this.setMode('session-only');
    return { outcome: 'refused', reason: 'save-failed' };
  }
}

/** Subscribable surface the UI needs; StudentLog satisfies it. */
export type LogStatusSource = Pick<StudentLog, 'subscribe'>;

/** Start-up: builds a log over the browser's storage (or the given store) and requests persistence without awaiting it. */
export function openStudentLog(
  options: {
    store?: KeyValueStore | null;
    storageManager?: { persist?: () => Promise<boolean> };
    /** Where 'storage' events from other windows arrive; defaults to the global scope when it can listen. */
    windowEvents?: EventTarget | null;
  } = {},
): StudentLog {
  const store = options.store === undefined ? getBrowserStorage() : options.store;
  const log = new StudentLog(createLogStorage(store));
  const windowEvents =
    options.windowEvents !== undefined
      ? options.windowEvents
      : typeof globalThis.addEventListener === 'function'
        ? globalThis
        : null;
  if (windowEvents) connectToOtherWindows(log, windowEvents);
  void requestPersistentStorage(options.storageManager);
  return log;
}
