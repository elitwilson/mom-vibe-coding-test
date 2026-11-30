import { STORAGE_KEY } from './storage';
import type { StudentLog } from './student-log';

/**
 * Listens for 'storage' events on target and reloads the log only when another window
 * saved the app's key. A null key (storage cleared) or null new value (key removed) is
 * ignored: the app never clears or removes its key, and reloading would empty this window.
 * Returns a function that removes the listener.
 */
export function connectToOtherWindows(
  log: Pick<StudentLog, 'reloadFromOtherWindow'>,
  target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>,
): () => void {
  const handler = (event: Event) => {
    const { key, newValue } = event as Partial<StorageEvent>;
    if (key === STORAGE_KEY && newValue !== null && newValue !== undefined) {
      log.reloadFromOtherWindow();
    }
  };
  target.addEventListener('storage', handler);
  return () => target.removeEventListener('storage', handler);
}
