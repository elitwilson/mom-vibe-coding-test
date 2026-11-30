import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import StorageStatus from './StorageStatus.svelte';
import { StudentLog } from '../domain/student-log';
import { STORAGE_KEY, createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import type { Student } from '../domain/model';

const SAVING = 'Entries are stored in this browser. Reopen the same file to see them.';
const SESSION_ONLY =
  'This browser could not save entries on this device. Download each log before closing.';

function student(id: string, label: string): Student {
  return { id, label, skills: ['Use words'], episodeDescription: 'd', episodes: [] };
}

describe('StorageStatus', () => {
  it('shows the saving message in a status region on first render', () => {
    const log = new StudentLog(createLogStorage(new MemoryStore()));
    render(StorageStatus, { log });
    expect(screen.getByRole('status').textContent).toBe(SAVING);
  });

  it('shows the session-only message on first render when the log already cannot save', () => {
    const store = new MemoryStore();
    store.seed(STORAGE_KEY, '{not json');
    render(StorageStatus, { log: new StudentLog(createLogStorage(store)) });
    expect(screen.getByRole('status').textContent).toBe(SESSION_ONLY);
  });

  it('switches to the session-only message when saving fails and back when saving recovers', async () => {
    const store = new MemoryStore();
    const log = new StudentLog(createLogStorage(store));
    render(StorageStatus, { log });
    store.failWrites = true;
    log.addStudent(student('s1', 'A'));
    await tick();
    expect(screen.getByRole('status').textContent).toBe(SESSION_ONLY);

    store.failWrites = false;
    log.addStudent(student('s2', 'B'));
    await tick();
    expect(screen.getByRole('status').textContent).toBe(SAVING);
  });
});
