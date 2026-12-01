import { describe, expect, it, vi } from 'vitest';
import { StudentLog, openStudentLog } from './student-log';
import { STORAGE_KEY, createLogStorage } from './storage';
import { MemoryStore } from './testing/memory-store';
import { DEFAULT_EPISODE_DESCRIPTION, type Episode, type Student } from './model';

function student(id: string, label: string, overrides: Partial<Student> = {}): Student {
  return {
    id,
    label,
    skills: ['Use words'],
    episodeDescription: 'desc',
    episodes: [],
    ...overrides,
  };
}

function logOver(store: MemoryStore) {
  return new StudentLog(createLogStorage(store));
}

const NOT_JSON = '{not json';
const WRONG_SHAPE = JSON.stringify({ schemaVersion: 1, students: 'x' });
const NEWER = JSON.stringify({ schemaVersion: 2, students: [] });

describe('StudentLog start-up', () => {
  it('starts empty and in saving mode over empty storage, writing nothing', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    expect(log.students).toEqual([]);
    expect(log.mode).toBe('saving');
    expect(store.raw(STORAGE_KEY)).toBeNull();
  });

  it('loads previously saved students', () => {
    const store = new MemoryStore();
    logOver(store).addStudent(student('s1', 'A'));
    expect(logOver(store).students).toEqual([student('s1', 'A')]);
  });

  it.each([
    ['text that is not JSON', NOT_JSON],
    ['JSON of the wrong shape', WRONG_SHAPE],
    ['a newer schema version', NEWER],
  ])('is session-only and leaves stored bytes untouched after %s', (_n, text) => {
    const store = new MemoryStore();
    store.seed(STORAGE_KEY, text);
    const log = logOver(store);
    expect(log.mode).toBe('session-only');
    expect(log.addStudent(student('s1', 'A'))).toEqual({ outcome: 'kept-for-session' });
    expect(store.raw(STORAGE_KEY)).toBe(text);
    expect(log.students).toHaveLength(1);
  });

  it('is session-only with no students when reading storage throws', () => {
    const store = new MemoryStore();
    store.failReads = true;
    const log = logOver(store);
    expect(log.mode).toBe('session-only');
    expect(log.students).toEqual([]);
  });

  it('is session-only with no students when storage is unavailable', () => {
    const log = new StudentLog(createLogStorage(null));
    expect(log.mode).toBe('session-only');
    expect(log.students).toEqual([]);
  });
});

describe('StudentLog addStudent', () => {
  it('keeps the student and reports saved when the save succeeds', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    expect(log.addStudent(student('s1', 'A'))).toEqual({ outcome: 'saved' });
    expect(log.students).toEqual([student('s1', 'A')]);
    expect(JSON.parse(store.raw(STORAGE_KEY)!).schemaVersion).toBe(1);
  });

  it('keeps the student for the session and switches to session-only when the save fails', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    store.failWrites = true;
    expect(log.addStudent(student('s1', 'A'))).toEqual({ outcome: 'kept-for-session' });
    expect(log.students).toEqual([student('s1', 'A')]);
    expect(log.mode).toBe('session-only');
  });

  it('retries after a write failure, writes the whole record, and returns to saving mode', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    store.failWrites = true;
    log.addStudent(student('s1', 'A'));
    store.failWrites = false;
    expect(log.addStudent(student('s2', 'B'))).toEqual({ outcome: 'saved' });
    expect(log.mode).toBe('saving');
    expect(logOver(store).students).toEqual([student('s1', 'A'), student('s2', 'B')]);
  });

  it('refuses a label that equals an existing label ignoring case, writing nothing', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'AB'));
    const before = store.raw(STORAGE_KEY);
    expect(log.addStudent(student('s2', 'ab'))).toEqual({
      outcome: 'refused',
      reason: 'label-in-use',
    });
    expect(store.raw(STORAGE_KEY)).toBe(before);
    expect(log.students).toHaveLength(1);
  });

  it('refuses an id that is already in use, writing nothing', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    const before = store.raw(STORAGE_KEY);
    expect(log.addStudent(student('s1', 'B'))).toEqual({ outcome: 'refused', reason: 'id-in-use' });
    expect(store.raw(STORAGE_KEY)).toBe(before);
  });

  it('stores a copy so later mutation by the caller does not change the log', () => {
    const log = logOver(new MemoryStore());
    const s = student('s1', 'A');
    log.addStudent(s);
    s.label = 'Changed';
    s.skills.push('x');
    expect(log.students[0].label).toBe('A');
    expect(log.students[0].skills).toEqual(['Use words']);
  });
});

describe('StudentLog replaceStudent', () => {
  it('swaps in the student at the same position and reports saved', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    log.addStudent(student('s2', 'B'));
    log.addStudent(student('s3', 'C'));
    const replacement = student('s2', 'B2', { skills: ['a', 'b'] });
    expect(log.replaceStudent(replacement)).toEqual({ outcome: 'saved' });
    expect(log.students.map((s) => s.id)).toEqual(['s1', 's2', 's3']);
    expect(log.students[1]).toEqual(replacement);
    expect(logOver(store).students).toEqual(log.students);
  });

  it('allows a student to change only the case of its own label', () => {
    const log = logOver(new MemoryStore());
    log.addStudent(student('s1', 'ab'));
    expect(log.replaceStudent(student('s1', 'AB'))).toEqual({ outcome: 'saved' });
  });

  it('refuses an unknown id as student-not-found', () => {
    const log = logOver(new MemoryStore());
    log.addStudent(student('s1', 'A'));
    expect(log.replaceStudent(student('nope', 'Z'))).toEqual({
      outcome: 'refused',
      reason: 'student-not-found',
    });
    expect(log.students).toEqual([student('s1', 'A')]);
  });

  it('refuses a label clashing with a different student ignoring case', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    log.addStudent(student('s2', 'B'));
    const before = store.raw(STORAGE_KEY);
    expect(log.replaceStudent(student('s2', 'a'))).toEqual({
      outcome: 'refused',
      reason: 'label-in-use',
    });
    expect(store.raw(STORAGE_KEY)).toBe(before);
    expect(log.students[1].label).toBe('B');
  });

  it('refuses with save-failed and leaves memory exactly as it was when the save fails', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    const before = structuredClone(log.students);
    store.failWrites = true;
    expect(log.replaceStudent(student('s1', 'A2'))).toEqual({
      outcome: 'refused',
      reason: 'save-failed',
    });
    expect(log.students).toEqual(before);
    expect(log.mode).toBe('session-only');
  });

  it('succeeds after a write failure clears, since write failures do not lock out changes', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    store.failWrites = true;
    log.addStudent(student('s2', 'B'));
    store.failWrites = false;
    expect(log.replaceStudent(student('s1', 'A2'))).toEqual({ outcome: 'saved' });
    expect(log.mode).toBe('saving');
    expect(logOver(store).students.map((s) => s.label)).toEqual(['A2', 'B']);
  });

  it('refuses with save-failed and writes nothing after a read failure', () => {
    const store = new MemoryStore();
    store.seed(STORAGE_KEY, NOT_JSON);
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    expect(log.replaceStudent(student('s1', 'A2'))).toEqual({
      outcome: 'refused',
      reason: 'save-failed',
    });
    expect(log.students[0].label).toBe('A');
    expect(store.raw(STORAGE_KEY)).toBe(NOT_JSON);
  });
});

describe('StudentLog removeStudent', () => {
  it('removes only that student, keeps the others in order, and persists the remainder', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    log.addStudent(student('s2', 'B'));
    log.addStudent(student('s3', 'C'));
    expect(log.removeStudent('s2')).toEqual({ outcome: 'saved' });
    expect(log.students.map((s) => s.id)).toEqual(['s1', 's3']);
    expect(logOver(store).students.map((s) => s.id)).toEqual(['s1', 's3']);
  });

  it('refuses an unknown id as student-not-found without touching storage', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    const before = store.raw(STORAGE_KEY);
    expect(log.removeStudent('nope')).toEqual({ outcome: 'refused', reason: 'student-not-found' });
    expect(store.raw(STORAGE_KEY)).toBe(before);
    expect(log.students).toHaveLength(1);
  });

  it('refuses with save-failed and leaves memory exactly as it was when the save fails', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    const before = structuredClone(log.students);
    store.failWrites = true;
    expect(log.removeStudent('s1')).toEqual({ outcome: 'refused', reason: 'save-failed' });
    expect(log.students).toEqual(before);
    expect(log.mode).toBe('session-only');
  });

  it('refuses with save-failed and writes nothing after a read failure', () => {
    const store = new MemoryStore();
    store.seed(STORAGE_KEY, NOT_JSON);
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    expect(log.removeStudent('s1')).toEqual({ outcome: 'refused', reason: 'save-failed' });
    expect(log.students).toHaveLength(1);
    expect(store.raw(STORAGE_KEY)).toBe(NOT_JSON);
  });
});

describe('StudentLog setSkills', () => {
  const walker = (id: string, label: string) =>
    student(id, label, {
      skills: ['Walk away', 'Use words'],
      episodes: [
        {
          id: 'e1',
          setting: 'arrival',
          justBefore: 'T',
          hit: false,
          skill: 'Walk away',
          localDateTime: '2026-01-01T09:00',
        },
      ],
    });

  it('stores the checked skills in order and reports saved', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(walker('s1', 'A'));
    expect(log.setSkills('s1', [' Step away ', '', 'Ask for help'])).toEqual({ outcome: 'saved' });
    expect(log.students[0].skills).toEqual(['Step away', 'Ask for help']);
  });

  it('is read back in order by a new log over the same store', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(walker('s1', 'A'));
    log.setSkills('s1', ['Ask for help', 'Step away']);
    expect(logOver(store).students[0].skills).toEqual(['Ask for help', 'Step away']);
  });

  it('keeps the new skills for the session and switches to session-only when the save fails', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(walker('s1', 'A'));
    store.failWrites = true;
    expect(log.setSkills('s1', ['Step away'])).toEqual({ outcome: 'kept-for-session' });
    expect(log.students[0].skills).toEqual(['Step away']);
    expect(log.mode).toBe('session-only');
  });

  it('refuses an unknown student id without saving', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(walker('s1', 'A'));
    const before = store.raw(STORAGE_KEY);
    expect(log.setSkills('nope', ['Step away'])).toEqual({
      outcome: 'refused',
      reason: 'student-not-found',
    });
    expect(store.raw(STORAGE_KEY)).toBe(before);
  });

  it('throws RangeError for skills that fail the check and changes nothing', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(walker('s1', 'A'));
    const before = store.raw(STORAGE_KEY);
    expect(() => log.setSkills('s1', [])).toThrow(RangeError);
    expect(() => log.setSkills('s1', ['a', 'A'])).toThrow(RangeError);
    expect(() => log.setSkills('s1', ['a', 'b', 'c', 'd', 'e'])).toThrow(RangeError);
    expect(log.students[0].skills).toEqual(['Walk away', 'Use words']);
    expect(store.raw(STORAGE_KEY)).toBe(before);
  });

  it('leaves recorded episodes with the skill wording they were recorded with', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(walker('s1', 'A'));
    log.setSkills('s1', ['Step away']);
    expect(log.students[0].episodes[0].skill).toBe('Walk away');
    expect(logOver(store).students[0].episodes[0].skill).toBe('Walk away');
  });

  it('keeps a skills edit in memory and writes nothing when stored data could not be read', () => {
    const store = new MemoryStore();
    store.seed(STORAGE_KEY, NOT_JSON);
    const log = logOver(store);
    log.addStudent(walker('s1', 'A'));
    expect(log.setSkills('s1', ['Step away'])).toEqual({ outcome: 'kept-for-session' });
    expect(log.students[0].skills).toEqual(['Step away']);
    expect(store.raw(STORAGE_KEY)).toBe(NOT_JSON);
  });
});

describe('StudentLog setEpisodeDescription', () => {
  it('stores the trimmed description and reports saved', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    expect(log.setEpisodeDescription('s1', '  New text\nline two  ')).toEqual({ outcome: 'saved' });
    expect(log.students[0].episodeDescription).toBe('New text\nline two');
    expect(logOver(store).students[0].episodeDescription).toBe('New text\nline two');
  });

  it('stores the default description for whitespace-only text', () => {
    const log = logOver(new MemoryStore());
    log.addStudent(student('s1', 'A'));
    log.setEpisodeDescription('s1', '   ');
    expect(log.students[0].episodeDescription).toBe(DEFAULT_EPISODE_DESCRIPTION);
  });

  it('changes only the episode description', () => {
    const log = logOver(new MemoryStore());
    const original = student('s1', 'A', { skills: ['Walk away'] });
    log.addStudent(original);
    log.addStudent(student('s2', 'B'));
    log.setEpisodeDescription('s1', 'Changed');
    expect(log.students[0]).toEqual({ ...original, episodeDescription: 'Changed' });
    expect(log.students[1]).toEqual(student('s2', 'B'));
  });

  it('keeps the description for the session and switches to session-only when the save fails', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    store.failWrites = true;
    expect(log.setEpisodeDescription('s1', 'Changed')).toEqual({ outcome: 'kept-for-session' });
    expect(log.students[0].episodeDescription).toBe('Changed');
    expect(log.mode).toBe('session-only');
  });

  it('refuses an unknown student id without saving', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    const before = store.raw(STORAGE_KEY);
    expect(log.setEpisodeDescription('nope', 'Changed')).toEqual({
      outcome: 'refused',
      reason: 'student-not-found',
    });
    expect(log.students[0].episodeDescription).toBe('desc');
    expect(store.raw(STORAGE_KEY)).toBe(before);
  });

  it('accepts a description longer than the editor limit', () => {
    const log = logOver(new MemoryStore());
    log.addStudent(student('s1', 'A'));
    const long = 'x'.repeat(700);
    expect(log.setEpisodeDescription('s1', long)).toEqual({ outcome: 'saved' });
    expect(log.students[0].episodeDescription).toBe(long);
  });
});

describe('openStudentLog', () => {
  it('builds a working log over the given store', () => {
    const store = new MemoryStore();
    const log = openStudentLog({ store, storageManager: {} });
    expect(log.addStudent(student('s1', 'A'))).toEqual({ outcome: 'saved' });
    expect(openStudentLog({ store, storageManager: {} }).students).toHaveLength(1);
  });

  it('reloads students when a matching storage event arrives on the window events target', () => {
    const store = new MemoryStore();
    const target = new EventTarget();
    const log = openStudentLog({ store, storageManager: {}, windowEvents: target });
    logOver(store).addStudent(student('s1', 'A'));
    target.dispatchEvent(Object.assign(new Event('storage'), { key: STORAGE_KEY, newValue: '{}' }));
    expect(log.students).toEqual([student('s1', 'A')]);
  });

  it('opens without listening when window events are null', () => {
    expect(() =>
      openStudentLog({ store: new MemoryStore(), storageManager: {}, windowEvents: null }),
    ).not.toThrow();
  });

  it('is session-only when the given store is null', () => {
    expect(openStudentLog({ store: null, storageManager: {} }).mode).toBe('session-only');
  });

  it('requests persistent storage without waiting for it', () => {
    const persist = vi.fn(() => new Promise<boolean>(() => {}));
    const log = openStudentLog({ store: new MemoryStore(), storageManager: { persist } });
    expect(persist).toHaveBeenCalledOnce();
    expect(log.mode).toBe('saving');
  });

  it.each([
    ['resolves false', { persist: async () => false }],
    ['rejects', { persist: () => Promise.reject(new Error('x')) }],
    ['is missing', {}],
  ])('starts without an unhandled rejection when persist %s', async (_n, storageManager) => {
    const log = openStudentLog({ store: new MemoryStore(), storageManager });
    await new Promise((r) => setTimeout(r, 0));
    expect(log.mode).toBe('saving');
  });
});

describe('StudentLog persistence across instances', () => {
  it('a new log over the same store sees the same students in saving mode', () => {
    const store = new MemoryStore();
    const first = logOver(store);
    first.addStudent(student('s1', 'A'));
    first.addStudent(student('s2', 'B'));
    first.replaceStudent(student('s1', 'A2', { skills: ['x', 'y'] }));
    const second = logOver(store);
    expect(second.students).toEqual(first.students);
    expect(second.mode).toBe('saving');
  });
});

describe('StudentLog subscribe', () => {
  it('calls the listener synchronously with the current snapshot before returning', () => {
    const log = logOver(new MemoryStore());
    const listener = vi.fn();
    log.subscribe(listener);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({
      students: [],
      mode: 'saving',
      updatedFromAnotherWindow: false,
    });
  });

  it('reports session-only in the immediate snapshot when stored data is unreadable', () => {
    const store = new MemoryStore();
    store.seed(STORAGE_KEY, NOT_JSON);
    const listener = vi.fn();
    logOver(store).subscribe(listener);
    expect(listener.mock.calls[0][0].mode).toBe('session-only');
  });

  it('notifies a snapshot with session-only and the new student when a save fails, and saving again once a save succeeds', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    const listener = vi.fn();
    log.subscribe(listener);
    store.failWrites = true;
    log.addStudent(student('s1', 'A'));
    const failed = listener.mock.calls.at(-1)![0];
    expect(failed.mode).toBe('session-only');
    expect(failed.students).toEqual([student('s1', 'A')]);

    store.failWrites = false;
    log.addStudent(student('s2', 'B'));
    const recovered = listener.mock.calls.at(-1)![0];
    expect(recovered.mode).toBe('saving');
    expect(recovered.students).toHaveLength(2);
  });

  it('notifies after a successful add with the new student list', () => {
    const log = logOver(new MemoryStore());
    const listener = vi.fn();
    log.subscribe(listener);
    log.addStudent(student('s1', 'A'));
    expect(listener.mock.calls.length).toBeGreaterThan(1);
    expect(listener.mock.calls.at(-1)![0].students).toEqual([student('s1', 'A')]);
  });

  it('does not notify for a refused add that changes nothing', () => {
    const log = logOver(new MemoryStore());
    log.addStudent(student('s1', 'Alpha'));
    const listener = vi.fn();
    log.subscribe(listener);
    listener.mockClear();
    expect(log.addStudent(student('s2', 'ALPHA'))).toEqual({
      outcome: 'refused',
      reason: 'label-in-use',
    });
    expect(listener).not.toHaveBeenCalled();
  });

  it('does not notify for a failed replace when already session-only', () => {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A'));
    store.failWrites = true;
    log.replaceStudent(student('s1', 'A', { episodeDescription: 'x' }));
    const listener = vi.fn();
    log.subscribe(listener);
    listener.mockClear();
    log.replaceStudent(student('s1', 'A', { episodeDescription: 'y' }));
    expect(listener).not.toHaveBeenCalled();
  });

  it('stops calling a listener after it unsubscribes while other listeners keep being called', () => {
    const log = logOver(new MemoryStore());
    const gone = vi.fn();
    const kept = vi.fn();
    const unsubscribe = log.subscribe(gone);
    log.subscribe(kept);
    unsubscribe();
    gone.mockClear();
    kept.mockClear();
    log.addStudent(student('s1', 'A'));
    expect(gone).not.toHaveBeenCalled();
    expect(kept).toHaveBeenCalled();
  });

  it('still calls other listeners when one unsubscribes during notification', () => {
    const log = logOver(new MemoryStore());
    const second = vi.fn();
    let unsubscribeFirst = () => {};
    unsubscribeFirst = log.subscribe(() => unsubscribeFirst());
    log.subscribe(second);
    second.mockClear();
    log.addStudent(student('s1', 'A'));
    expect(second).toHaveBeenCalled();
  });
});

describe('StudentLog clearUpdatedFromAnotherWindow', () => {
  it('does not notify when the flag is already false', () => {
    const log = logOver(new MemoryStore());
    const listener = vi.fn();
    log.subscribe(listener);
    listener.mockClear();
    log.clearUpdatedFromAnotherWindow();
    expect(listener).not.toHaveBeenCalled();
    expect(log.updatedFromAnotherWindow).toBe(false);
  });
});

describe('StudentLog reloadFromOtherWindow', () => {
  it('replaces students with what storage holds, flags the update, stays saving, and notifies', () => {
    const store = new MemoryStore();
    const a = logOver(store);
    const b = logOver(store);
    const listener = vi.fn();
    a.subscribe(listener);
    b.addStudent(student('s1', 'A'));
    a.reloadFromOtherWindow();
    expect(a.students).toEqual(b.students);
    expect(a.updatedFromAnotherWindow).toBe(true);
    expect(a.mode).toBe('saving');
    expect(listener.mock.calls.at(-1)![0]).toEqual({
      students: b.students,
      mode: 'saving',
      updatedFromAnotherWindow: true,
    });
  });

  it('clears the flag and notifies when the interface acknowledges the update', () => {
    const store = new MemoryStore();
    const a = logOver(store);
    logOver(store).addStudent(student('s1', 'A'));
    a.reloadFromOtherWindow();
    const listener = vi.fn();
    a.subscribe(listener);
    listener.mockClear();
    a.clearUpdatedFromAnotherWindow();
    expect(a.updatedFromAnotherWindow).toBe(false);
    expect(listener).toHaveBeenCalled();
    expect(listener.mock.calls.at(-1)![0].updatedFromAnotherWindow).toBe(false);
  });

  it('ignores another window while session-only after a write failure, keeping its unsaved student', () => {
    const store = new MemoryStore();
    const a = logOver(store);
    store.failWrites = true;
    a.addStudent(student('mine', 'Mine'));
    store.failWrites = false;
    logOver(store).addStudent(student('theirs', 'Theirs'));
    a.reloadFromOtherWindow();
    expect(a.students).toEqual([student('mine', 'Mine')]);
    expect(a.updatedFromAnotherWindow).toBe(false);
  });

  it('ignores another window while session-only after an unreadable start', () => {
    const store = new MemoryStore();
    store.seed(STORAGE_KEY, NOT_JSON);
    const a = logOver(store);
    a.addStudent(student('mine', 'Mine'));
    store.seed(STORAGE_KEY, JSON.stringify({ schemaVersion: 1, students: [student('x', 'X')] }));
    a.reloadFromOtherWindow();
    expect(a.students).toEqual([student('mine', 'Mine')]);
    expect(a.updatedFromAnotherWindow).toBe(false);
  });

  it.each([
    ['text that is not JSON', NOT_JSON],
    ['a newer schema version', NEWER],
  ])(
    'keeps students, goes session-only and never writes again when storage holds %s',
    (_n, text) => {
      const store = new MemoryStore();
      const a = logOver(store);
      a.addStudent(student('s1', 'A'));
      const listener = vi.fn();
      a.subscribe(listener);
      store.seed(STORAGE_KEY, text);
      a.reloadFromOtherWindow();
      expect(a.students).toEqual([student('s1', 'A')]);
      expect(a.mode).toBe('session-only');
      expect(a.updatedFromAnotherWindow).toBe(false);
      expect(listener.mock.calls.at(-1)![0].mode).toBe('session-only');

      expect(a.addStudent(student('s2', 'B'))).toEqual({ outcome: 'kept-for-session' });
      expect(store.raw(STORAGE_KEY)).toBe(text);
    },
  );

  it('keeps students and locks writing when reading storage throws', () => {
    const store = new MemoryStore();
    const a = logOver(store);
    a.addStudent(student('s1', 'A'));
    store.failReads = true;
    a.reloadFromOtherWindow();
    store.failReads = false;
    const before = store.raw(STORAGE_KEY);
    expect(a.students).toEqual([student('s1', 'A')]);
    expect(a.mode).toBe('session-only');
    a.addStudent(student('s2', 'B'));
    expect(store.raw(STORAGE_KEY)).toBe(before);
  });
});

function episode(id: string, overrides: Partial<Episode> = {}): Episode {
  return {
    id,
    setting: 'recess',
    justBefore: 'W',
    hit: true,
    skill: '',
    localDateTime: '2026-03-05T09:07',
    ...overrides,
  };
}

describe('StudentLog episodes', () => {
  function seeded(episodes: Episode[] = [episode('e1'), episode('e2')]) {
    const store = new MemoryStore();
    const log = logOver(store);
    log.addStudent(student('s1', 'A', { episodes }));
    log.addStudent(student('s2', 'B', { episodes: [episode('x1')] }));
    return { store, log };
  }

  describe('addEpisode', () => {
    it('appends to the end of the student episodes, reports saved, and persists it', () => {
      const { store, log } = seeded();
      const e = episode('e3', { hit: false, skill: 'Use words' });
      expect(log.addEpisode('s1', e)).toEqual({ outcome: 'saved' });
      expect(log.students[0].episodes.map((x) => x.id)).toEqual(['e1', 'e2', 'e3']);
      expect(logOver(store).students[0].episodes.at(-1)).toEqual(e);
    });

    it('keeps the episode for the session and switches to session-only when the save fails', () => {
      const { store, log } = seeded();
      store.failWrites = true;
      expect(log.addEpisode('s1', episode('e3'))).toEqual({ outcome: 'kept-for-session' });
      expect(log.students[0].episodes.at(-1)!.id).toBe('e3');
      expect(log.mode).toBe('session-only');
    });

    it('refuses an unknown student without writing or notifying', () => {
      const { store, log } = seeded();
      const before = store.raw(STORAGE_KEY);
      const listener = vi.fn();
      log.subscribe(listener);
      listener.mockClear();
      expect(log.addEpisode('nope', episode('e3'))).toEqual({
        outcome: 'refused',
        reason: 'student-not-found',
      });
      expect(store.raw(STORAGE_KEY)).toBe(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('refuses an id the student already has without writing or notifying', () => {
      const { store, log } = seeded();
      const before = store.raw(STORAGE_KEY);
      const listener = vi.fn();
      log.subscribe(listener);
      listener.mockClear();
      expect(log.addEpisode('s1', episode('e1', { hit: false, skill: 'x' }))).toEqual({
        outcome: 'refused',
        reason: 'id-in-use',
      });
      expect(store.raw(STORAGE_KEY)).toBe(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('throws RangeError for an episode that could not be loaded back, and writes nothing', () => {
      const { store, log } = seeded();
      const before = store.raw(STORAGE_KEY);
      expect(() =>
        log.addEpisode('s1', episode('e3', { localDateTime: '2026-02-30T10:00' })),
      ).toThrow(RangeError);
      expect(store.raw(STORAGE_KEY)).toBe(before);
    });

    it('stores a copy so later mutation of the caller object does not change the log', () => {
      const { log } = seeded();
      const e = episode('e3');
      log.addEpisode('s1', e);
      e.hit = false;
      e.skill = 'changed';
      expect(log.students[0].episodes.at(-1)).toEqual(episode('e3'));
    });
  });

  describe('updateEpisode', () => {
    it('replaces the episode in place keeping its position, and reports saved', () => {
      const { store, log } = seeded([episode('e1'), episode('e2'), episode('e3')]);
      const changed = episode('e2', { hit: false, skill: 'Use words', setting: 'lunch' });
      expect(log.updateEpisode('s1', changed)).toEqual({ outcome: 'saved' });
      expect(log.students[0].episodes).toEqual([episode('e1'), changed, episode('e3')]);
      expect(logOver(store).students[0].episodes[1]).toEqual(changed);
    });

    it('keeps the change for the session when the save fails', () => {
      const { store, log } = seeded();
      store.failWrites = true;
      expect(log.updateEpisode('s1', episode('e1', { skill: 'Use words' }))).toEqual({
        outcome: 'kept-for-session',
      });
      expect(log.students[0].episodes[0].skill).toBe('Use words');
      expect(log.mode).toBe('session-only');
    });

    it('refuses an unknown student or an unknown episode without writing or notifying', () => {
      const { store, log } = seeded();
      const before = store.raw(STORAGE_KEY);
      const listener = vi.fn();
      log.subscribe(listener);
      listener.mockClear();
      expect(log.updateEpisode('nope', episode('e1'))).toEqual({
        outcome: 'refused',
        reason: 'student-not-found',
      });
      expect(log.updateEpisode('s1', episode('zzz'))).toEqual({
        outcome: 'refused',
        reason: 'episode-not-found',
      });
      expect(store.raw(STORAGE_KEY)).toBe(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('throws RangeError for an episode that could not be loaded back, and writes nothing', () => {
      const { store, log } = seeded();
      const before = store.raw(STORAGE_KEY);
      expect(() =>
        log.updateEpisode('s1', episode('e1', { localDateTime: '2026-02-30T10:00' })),
      ).toThrow(RangeError);
      expect(store.raw(STORAGE_KEY)).toBe(before);
    });
  });

  describe('deleteEpisode', () => {
    it('removes the episode in memory and in storage and reports saved', () => {
      const { store, log } = seeded();
      expect(log.deleteEpisode('s1', 'e1')).toEqual({ outcome: 'saved' });
      expect(log.students[0].episodes.map((x) => x.id)).toEqual(['e2']);
      expect(logOver(store).students[0].episodes.map((x) => x.id)).toEqual(['e2']);
    });

    it('refuses save-failed and keeps the episode when the save fails', () => {
      const { store, log } = seeded();
      store.failWrites = true;
      expect(log.deleteEpisode('s1', 'e1')).toEqual({ outcome: 'refused', reason: 'save-failed' });
      expect(log.students[0].episodes.map((x) => x.id)).toEqual(['e1', 'e2']);
    });

    it('refuses an unknown student or episode before any save attempt', () => {
      const { store, log } = seeded();
      const before = store.raw(STORAGE_KEY);
      const listener = vi.fn();
      log.subscribe(listener);
      listener.mockClear();
      store.failWrites = true;
      expect(log.deleteEpisode('nope', 'e1')).toEqual({
        outcome: 'refused',
        reason: 'student-not-found',
      });
      expect(log.deleteEpisode('s1', 'zzz')).toEqual({
        outcome: 'refused',
        reason: 'episode-not-found',
      });
      expect(log.mode).toBe('saving');
      expect(store.raw(STORAGE_KEY)).toBe(before);
      expect(listener).not.toHaveBeenCalled();
    });
  });

  it.each([
    ['addEpisode', (l: StudentLog) => l.addEpisode('s1', episode('e3'))],
    [
      'updateEpisode',
      (l: StudentLog) => l.updateEpisode('s1', episode('e1', { hit: false, skill: 'k' })),
    ],
    ['deleteEpisode', (l: StudentLog) => l.deleteEpisode('s1', 'e2')],
  ])('%s notifies once and leaves other episodes and students untouched', (_n, act) => {
    const { log } = seeded([episode('e1'), episode('e2'), episode('e0')]);
    const otherStudent = structuredClone(log.students[1]);
    const untouched = structuredClone(log.students[0].episodes.find((e) => e.id === 'e0'));
    const listener = vi.fn();
    log.subscribe(listener);
    listener.mockClear();
    act(log);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(log.students[1]).toEqual(otherStudent);
    expect(log.students[0].episodes.find((e) => e.id === 'e0')).toEqual(untouched);
  });
});
