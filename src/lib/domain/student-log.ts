import { SCHEMA_VERSION, type Student } from './model';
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
      reason: 'save-failed' | 'label-in-use' | 'id-in-use' | 'student-not-found';
    };

export class StudentLog {
  private readonly storage: LogStorage;
  private list: Student[];
  private currentMode: StorageMode;
  // Set when stored data could not be read; never cleared, so a write can
  // never overwrite data the app did not understand.
  private readonly readLocked: boolean;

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
      this.currentMode = 'saving';
      return { outcome: 'saved' };
    }
    this.currentMode = 'session-only';
    if (kind === 'non-destructive') {
      this.list = next;
      return { outcome: 'kept-for-session' };
    }
    return { outcome: 'refused', reason: 'save-failed' };
  }
}

/** Start-up: builds a log over the browser's storage (or the given store) and requests persistence without awaiting it. */
export function openStudentLog(
  options: {
    store?: KeyValueStore | null;
    storageManager?: { persist?: () => Promise<boolean> };
  } = {},
): StudentLog {
  const store = options.store === undefined ? getBrowserStorage() : options.store;
  const log = new StudentLog(createLogStorage(store));
  void requestPersistentStorage(options.storageManager);
  return log;
}
