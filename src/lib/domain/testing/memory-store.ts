import type { KeyValueStore } from '../storage';

/** In-memory KeyValueStore for tests; can be told to throw on read or write. */
export class MemoryStore implements KeyValueStore {
  failReads = false;
  failWrites = false;
  private readonly data = new Map<string, string>();

  getItem(key: string): string | null {
    if (this.failReads) throw new Error('read failed');
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error('write failed');
    this.data.set(key, value);
  }

  /** Reads stored text without ever throwing. */
  raw(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  /** Seeds stored text directly, bypassing failWrites. */
  seed(key: string, value: string): void {
    this.data.set(key, value);
  }
}
