import { SCHEMA_VERSION, parseStoredRecord, type StoredRecord } from './model';

/** The subset of the Web Storage API used here; window.localStorage satisfies it. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const STORAGE_KEY = 'safe-hands-log';

export type LoadResult =
  | { ok: true; record: StoredRecord }
  | { ok: false; reason: 'unavailable' | 'unreadable' | 'invalid' | 'newer-version' };

export interface LogStorage {
  /** Never writes. Empty storage (getItem returns null) is ok with an empty record. */
  load(): LoadResult;
  /** Returns false (never throws) if setItem throws or no store exists. */
  save(record: StoredRecord): boolean;
}

/** store null = storage unavailable. */
export function createLogStorage(store: KeyValueStore | null): LogStorage {
  return {
    load() {
      if (!store) return { ok: false, reason: 'unavailable' };
      let text: string | null;
      try {
        text = store.getItem(STORAGE_KEY);
      } catch {
        return { ok: false, reason: 'unreadable' };
      }
      if (text === null) {
        return { ok: true, record: { schemaVersion: SCHEMA_VERSION, students: [] } };
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return { ok: false, reason: 'unreadable' };
      }
      return parseStoredRecord(parsed);
    },
    save(record) {
      if (!store) return false;
      try {
        store.setItem(STORAGE_KEY, JSON.stringify(record));
        return true;
      } catch {
        return false;
      }
    },
  };
}

/** globalThis.localStorage, or null if absent or if accessing it throws (storage disabled). */
export function getBrowserStorage(): KeyValueStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Best-effort persist(). Resolves true only if granted; never rejects. */
export async function requestPersistentStorage(
  storageManager: { persist?: () => Promise<boolean> } | undefined = globalThis.navigator?.storage,
): Promise<boolean> {
  try {
    if (typeof storageManager?.persist !== 'function') return false;
    return (await storageManager.persist()) === true;
  } catch {
    return false;
  }
}
