export interface Notices {
  /** The notice to show, or null. Reactive. */
  readonly current: string | null;
  /** Sets the notice, replacing any current one. */
  show(message: string): void;
  /** Removes the notice. */
  clear(): void;
}

export function createNotices(): Notices {
  let current = $state<string | null>(null);
  return {
    get current() {
      return current;
    },
    show(message) {
      current = message;
    },
    clear() {
      current = null;
    },
  };
}
