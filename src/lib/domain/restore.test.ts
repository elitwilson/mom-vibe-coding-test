import { describe, expect, it } from 'vitest';
import { applyRestore, decideRestore } from './restore';
import { StudentLog } from './student-log';
import { createLogStorage } from './storage';
import { MemoryStore } from './testing/memory-store';
import type { Student } from './model';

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

function logWith(...students: Student[]) {
  const store = new MemoryStore();
  const log = new StudentLog(createLogStorage(store));
  for (const s of students) log.addStudent(s);
  return { store, log };
}

describe('decideRestore', () => {
  const a = student('a', 'Room 4');
  const b = student('b', 'Room 5');

  it('replaces when the id matches, even if the label differs entirely or only in case', () => {
    expect(decideRestore(student('a', 'Renamed'), [a, b])).toEqual({
      kind: 'replace',
      existing: a,
    });
    expect(decideRestore(student('a', 'ROOM 4'), [a, b])).toEqual({ kind: 'replace', existing: a });
  });

  it('reports a label conflict ignoring case when no id matches', () => {
    expect(decideRestore(student('x', 'ROOM 4'), [a, b])).toEqual({
      kind: 'label-conflict',
      clashesWith: a,
      idMatch: null,
    });
  });

  it('reports a label conflict that also carries the id-matched student when the label clashes with a different one', () => {
    expect(decideRestore(student('a', 'room 5'), [a, b])).toEqual({
      kind: 'label-conflict',
      clashesWith: b,
      idMatch: a,
    });
  });

  it('reports a new student when neither id nor label matches', () => {
    expect(decideRestore(student('x', 'Room 9'), [a, b])).toEqual({ kind: 'new' });
  });

  it('changes neither the stored list nor its students', () => {
    const stored = [student('a', 'Room 4'), student('b', 'Room 5')];
    const snapshot = structuredClone(stored);
    decideRestore(student('a', 'room 5'), stored);
    expect(stored).toEqual(snapshot);
  });
});

describe('applyRestore', () => {
  it('replaces the id-matched student with exactly the imported one, including a changed label', () => {
    const { store, log } = logWith(student('a', 'Room 4'));
    const imported = student('a', 'Renamed', { skills: ['One', 'Two'] });
    expect(applyRestore(log, imported)).toEqual({ outcome: 'saved' });
    expect(log.students).toEqual([imported]);
    expect(new StudentLog(createLogStorage(store)).students).toEqual([imported]);
  });

  it('adds an unmatched student keeping its original id', () => {
    const { store, log } = logWith(student('a', 'Room 4'));
    const imported = student('zz', 'Room 9');
    expect(applyRestore(log, imported)).toEqual({ outcome: 'saved' });
    expect(log.students.map((s) => s.id)).toEqual(['a', 'zz']);
    expect(new StudentLog(createLogStorage(store)).students).toContainEqual(imported);
  });

  it('adds under a trimmed teacher-chosen label with the imported id', () => {
    const { log } = logWith(student('a', 'Room 4'));
    const imported = student('x', 'Room 4');
    expect(applyRestore(log, imported, { label: '  New name ' })).toEqual({ outcome: 'saved' });
    expect(log.students).toContainEqual({ ...imported, label: 'New name' });
  });

  it('refuses a blank chosen label without changing the log', () => {
    const { log } = logWith(student('a', 'Room 4'));
    const before = structuredClone(log.students);
    expect(applyRestore(log, student('x', 'Room 4'), { label: '   ' })).toEqual({
      outcome: 'refused',
      reason: 'label-empty',
    });
    expect(log.students).toEqual(before);
  });

  it('refuses a chosen label that still clashes ignoring case without changing the log', () => {
    const { log } = logWith(student('a', 'Room 4'));
    const before = structuredClone(log.students);
    expect(applyRestore(log, student('x', 'Other'), { label: 'ROOM 4' })).toEqual({
      outcome: 'refused',
      reason: 'label-in-use',
    });
    expect(log.students).toEqual(before);
  });

  it('replaces the id-matched student under a fresh label when the imported label clashed with a different student', () => {
    const { log } = logWith(student('a', 'Room 4'), student('b', 'Room 5'));
    const imported = student('a', 'room 5', { skills: ['Imported'] });
    expect(applyRestore(log, imported, { label: 'Fresh' })).toEqual({ outcome: 'saved' });
    expect(log.students).toEqual([{ ...imported, label: 'Fresh' }, student('b', 'Room 5')]);
  });

  it('refuses a replace whose save fails and leaves the data unchanged', () => {
    const { store, log } = logWith(student('a', 'Room 4'));
    const before = structuredClone(log.students);
    store.failWrites = true;
    expect(applyRestore(log, student('a', 'Renamed'))).toEqual({
      outcome: 'refused',
      reason: 'save-failed',
    });
    expect(log.students).toEqual(before);
  });

  it('keeps an added student for the session when its save fails', () => {
    const { store, log } = logWith(student('a', 'Room 4'));
    store.failWrites = true;
    const imported = student('x', 'Room 9');
    expect(applyRestore(log, imported)).toEqual({ outcome: 'kept-for-session' });
    expect(log.students).toContainEqual(imported);
  });
});
