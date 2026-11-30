import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  STORAGE_KEY,
  createLogStorage,
  getBrowserStorage,
  requestPersistentStorage,
} from './storage';
import { MemoryStore } from './testing/memory-store';
import type { StoredRecord } from './model';

const record: StoredRecord = {
  schemaVersion: 1,
  students: [
    {
      id: 's1',
      label: 'Student A',
      skills: ['Use words'],
      episodeDescription: 'd',
      episodes: [],
    },
  ],
};

describe('createLogStorage load', () => {
  it('returns an empty record for empty storage without writing', () => {
    const store = new MemoryStore();
    expect(createLogStorage(store).load()).toEqual({
      ok: true,
      record: { schemaVersion: 1, students: [] },
    });
    expect(store.raw(STORAGE_KEY)).toBeNull();
  });

  it('reads back a saved record exactly', () => {
    const store = new MemoryStore();
    const storage = createLogStorage(store);
    expect(storage.save(record)).toBe(true);
    expect(storage.load()).toEqual({ ok: true, record });
  });

  it('writes the record as JSON under the storage key', () => {
    const store = new MemoryStore();
    createLogStorage(store).save(record);
    expect(JSON.parse(store.raw(STORAGE_KEY)!)).toEqual(record);
  });

  it('reports unreadable when getItem throws', () => {
    const store = new MemoryStore();
    store.failReads = true;
    expect(createLogStorage(store).load()).toEqual({ ok: false, reason: 'unreadable' });
  });

  it('reports unreadable when the stored text is not JSON', () => {
    const store = new MemoryStore();
    store.seed(STORAGE_KEY, '{not json');
    expect(createLogStorage(store).load()).toEqual({ ok: false, reason: 'unreadable' });
  });

  it('reports invalid for JSON of the wrong shape', () => {
    const store = new MemoryStore();
    store.seed(STORAGE_KEY, JSON.stringify({ schemaVersion: 1, students: 'x' }));
    expect(createLogStorage(store).load()).toEqual({ ok: false, reason: 'invalid' });
  });

  it('reports newer-version for a schema version above 1', () => {
    const store = new MemoryStore();
    store.seed(STORAGE_KEY, JSON.stringify({ schemaVersion: 2, students: [] }));
    expect(createLogStorage(store).load()).toEqual({ ok: false, reason: 'newer-version' });
  });

  it('never writes while loading, even unreadable data', () => {
    const store = new MemoryStore();
    store.seed(STORAGE_KEY, '{not json');
    createLogStorage(store).load();
    expect(store.raw(STORAGE_KEY)).toBe('{not json');
  });
});

describe('createLogStorage save', () => {
  it('returns false instead of throwing when setItem throws', () => {
    const store = new MemoryStore();
    store.failWrites = true;
    expect(createLogStorage(store).save(record)).toBe(false);
  });

  it('reports unavailable on load and false on save when there is no store', () => {
    const storage = createLogStorage(null);
    expect(storage.load()).toEqual({ ok: false, reason: 'unavailable' });
    expect(storage.save(record)).toBe(false);
  });
});

describe('getBrowserStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns null when the localStorage global is absent', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(getBrowserStorage()).toBeNull();
  });

  it('returns null rather than throwing when accessing localStorage throws', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('SecurityError');
      },
    });
    try {
      expect(getBrowserStorage()).toBeNull();
    } finally {
      if (original) Object.defineProperty(globalThis, 'localStorage', original);
      else delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  });
});

describe('requestPersistentStorage', () => {
  it('resolves false when there is no storage manager', async () => {
    await expect(requestPersistentStorage(undefined)).resolves.toBe(false);
  });

  it('resolves false when persist is missing', async () => {
    await expect(requestPersistentStorage({})).resolves.toBe(false);
  });

  it('resolves true when persist is granted', async () => {
    await expect(requestPersistentStorage({ persist: async () => true })).resolves.toBe(true);
  });

  it('resolves false when persist is refused', async () => {
    await expect(requestPersistentStorage({ persist: async () => false })).resolves.toBe(false);
  });

  it('resolves false instead of rejecting when persist rejects', async () => {
    await expect(
      requestPersistentStorage({ persist: () => Promise.reject(new Error('x')) }),
    ).resolves.toBe(false);
  });
});
