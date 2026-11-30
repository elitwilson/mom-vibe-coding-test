import { describe, it, expect } from 'vitest';
import { createId } from './id';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('createId', () => {
  it('returns 1000 distinct v4 UUIDs with the real crypto', () => {
    const ids = new Set(Array.from({ length: 1000 }, () => createId()));
    expect(ids.size).toBe(1000);
    for (const id of ids) expect(id).toMatch(UUID_V4);
  });

  it('returns 1000 distinct v4 UUIDs when only getRandomValues exists', () => {
    const onlyRandomValues = {
      getRandomValues: <T extends ArrayBufferView | null>(array: T): T =>
        crypto.getRandomValues(array as Uint8Array<ArrayBuffer>) as unknown as T,
    };
    const ids = new Set(Array.from({ length: 1000 }, () => createId(onlyRandomValues)));
    expect(ids.size).toBe(1000);
    for (const id of ids) expect(id).toMatch(UUID_V4);
  });

  it('sets version and variant bits even when the random bytes are all ones', () => {
    const allOnes = {
      getRandomValues: <T extends ArrayBufferView | null>(array: T): T => {
        new Uint8Array((array as ArrayBufferView).buffer).fill(0xff);
        return array;
      },
    };
    expect(createId(allOnes)).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
  });

  it('uses randomUUID when it is a function', () => {
    const stub = {
      getRandomValues: crypto.getRandomValues.bind(crypto),
      randomUUID: () => 'fixed',
    };
    expect(createId(stub as never)).toBe('fixed');
  });
});
