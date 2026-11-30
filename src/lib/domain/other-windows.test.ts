import { describe, expect, it, vi } from 'vitest';
import { connectToOtherWindows } from './other-windows';
import { STORAGE_KEY } from './storage';

function storageEvent(key: string | null, newValue: string | null): Event {
  return Object.assign(new Event('storage'), { key, newValue });
}

function setup() {
  const log = { reloadFromOtherWindow: vi.fn() };
  const target = new EventTarget();
  const disconnect = connectToOtherWindows(log, target);
  return { log, target, disconnect };
}

describe('connectToOtherWindows', () => {
  it('reloads the log once when the app key is saved with a new value', () => {
    const { log, target } = setup();
    target.dispatchEvent(storageEvent(STORAGE_KEY, '{}'));
    expect(log.reloadFromOtherWindow).toHaveBeenCalledOnce();
  });

  it.each([
    ['another key', 'other-key', '{}'],
    ['a cleared storage (null key)', null, null],
    ['a removed app key (null new value)', STORAGE_KEY, null],
  ])('ignores a storage event for %s', (_n, key, newValue) => {
    const { log, target } = setup();
    target.dispatchEvent(storageEvent(key, newValue));
    expect(log.reloadFromOtherWindow).not.toHaveBeenCalled();
  });

  it('stops reloading after disconnecting', () => {
    const { log, target, disconnect } = setup();
    disconnect();
    target.dispatchEvent(storageEvent(STORAGE_KEY, '{}'));
    expect(log.reloadFromOtherWindow).not.toHaveBeenCalled();
  });
});
