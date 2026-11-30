import { describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';
import { createNotices } from './notice.svelte';

describe('createNotices', () => {
  it('starts with no notice', () => {
    expect(createNotices().current).toBeNull();
  });

  it('shows a notice, replaces it with the next, and clears it', () => {
    const notices = createNotices();
    notices.show('A');
    expect(notices.current).toBe('A');
    notices.show('B');
    expect(notices.current).toBe('B');
    notices.clear();
    expect(notices.current).toBeNull();
  });

  it('keeps separately created stores independent', () => {
    const a = createNotices();
    const b = createNotices();
    a.show('A');
    expect(b.current).toBeNull();
  });

  it('is reactive: an effect re-runs when the notice changes', () => {
    const notices = createNotices();
    const seen: (string | null)[] = [];
    const stop = $effect.root(() => {
      $effect(() => {
        seen.push(notices.current);
      });
    });
    flushSync();
    notices.show('A');
    flushSync();
    notices.clear();
    flushSync();
    stop();
    expect(seen).toEqual([null, 'A', null]);
  });
});
