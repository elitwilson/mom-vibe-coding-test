import { describe, it, expect, vi, beforeEach } from 'vitest';
import { tick } from 'svelte';
import { render, screen, fireEvent, cleanup } from '@testing-library/svelte';
import DeleteStudentDialog from './DeleteStudentDialog.svelte';
import { StudentLog } from '../domain/student-log';
import { createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import type { Episode, Student } from '../domain/model';
import { downloadStudentLog, savedAsMessage } from '../browser/download';

const DOWNLOAD_NOTE =
  "The download includes recorded episodes, the teaching skills you've saved for this student, and the episode description from their staff recording sheet.";

vi.mock('../browser/download', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../browser/download')>()),
  downloadStudentLog: vi.fn(() => 'Safe-Hands-Log-Student-A-2026-11-30.csv'),
}));

const REFUSED = 'This browser could not save the change. No student was deleted.';

function episode(n: number): Episode {
  return {
    id: `e${n}`,
    setting: 'arrival',
    justBefore: 'T',
    hit: false,
    skill: '',
    localDateTime: `2026-11-0${n}T09:00`,
  };
}

function studentA(entries: number): Student {
  return {
    id: 's1',
    label: 'Student A',
    skills: ['Use words'],
    episodeDescription: 'd',
    episodes: Array.from({ length: entries }, (_, i) => episode(i + 1)),
  };
}

function setup(entries: number) {
  const store = new MemoryStore();
  const log = new StudentLog(createLogStorage(store));
  const student = studentA(entries);
  log.addStudent(student);
  return { store, log, student: log.students[0] };
}

async function openDialog(log: StudentLog, student: Student) {
  const ondeleted = vi.fn();
  const view = render(DeleteStudentDialog, { open: false, log, student, ondeleted });
  await view.rerender({ open: true });
  await tick();
  return { ...view, ondeleted };
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const status = () => screen.getByRole('status');

beforeEach(() => vi.mocked(downloadStudentLog).mockClear());

describe('DeleteStudentDialog', () => {
  it('names the student and entry count, orders its buttons, and focuses Cancel', async () => {
    const { log, student } = setup(2);
    await openDialog(log, student);
    expect(screen.getByRole('dialog', { name: 'Delete Student A?' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'This permanently removes Student A and 2 saved entries from Safe Hands Log. To keep a copy, click Download log for Excel first. Any copies you already downloaded will stay on your device.',
      ),
    ).toBeInTheDocument();
    const names = screen
      .getAllByRole('button')
      .map((b) => b.textContent?.trim())
      .filter((t) => t !== 'Close' && t);
    expect(names).toEqual(['Cancel', 'Download log for Excel', 'Delete Student A']);
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(status()).toHaveTextContent('');
  });

  it('offers no download and omits the keep-a-copy sentence for a student with no entries', async () => {
    const { log, student } = setup(0);
    await openDialog(log, student);
    expect(screen.queryByRole('button', { name: 'Download log for Excel' })).toBeNull();
    expect(
      screen.getByText(
        'This permanently removes Student A and 0 saved entries from Safe Hands Log. Any copies you already downloaded will stay on your device.',
      ),
    ).toBeInTheDocument();
  });

  it('says what the CSV download contains only when the download is offered', async () => {
    const withEntries = setup(2);
    await openDialog(withEntries.log, withEntries.student);
    expect(screen.getByText(DOWNLOAD_NOTE)).toBeInTheDocument();
    cleanup();
    const none = setup(0);
    await openDialog(none.log, none.student);
    expect(screen.queryByText(DOWNLOAD_NOTE)).toBeNull();
  });

  it('closes with nothing changed when Cancel is clicked', async () => {
    const { log, student } = setup(1);
    const { ondeleted } = await openDialog(log, student);
    await click('Cancel');
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(log.students).toHaveLength(1);
    expect(ondeleted).not.toHaveBeenCalled();
  });

  it('closes with nothing changed on Escape and on the close button', async () => {
    const { log, student } = setup(1);
    const { ondeleted, rerender } = await openDialog(log, student);
    await fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
    await rerender({ open: true });
    await tick();
    await click('Close');
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(log.students).toHaveLength(1);
    expect(ondeleted).not.toHaveBeenCalled();
  });

  it('downloads the log first, reports the saved file in its own status line and stays open', async () => {
    const { log, student } = setup(2);
    const { ondeleted } = await openDialog(log, student);
    await click('Download log for Excel');
    expect(downloadStudentLog).toHaveBeenCalledWith(student);
    expect(status()).toHaveTextContent(savedAsMessage('Safe-Hands-Log-Student-A-2026-11-30.csv'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(log.students).toHaveLength(1);
    expect(ondeleted).not.toHaveBeenCalled();
  });

  it('removes the student, closes and reports the deleted label once', async () => {
    const { log, student } = setup(2);
    const { ondeleted } = await openDialog(log, student);
    await click('Delete Student A');
    await tick();
    expect(log.students).toEqual([]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(ondeleted).toHaveBeenCalledTimes(1);
    expect(ondeleted).toHaveBeenCalledWith('Student A');
  });

  it('stays open with the refused message and keeps the student when the save fails, then reopens clean', async () => {
    const { store, log, student } = setup(1);
    const { ondeleted, rerender } = await openDialog(log, student);
    store.failWrites = true;
    await click('Delete Student A');
    expect(status()).toHaveTextContent(REFUSED);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(log.students).toHaveLength(1);
    expect(ondeleted).not.toHaveBeenCalled();
    await click('Cancel');
    await tick();
    await rerender({ open: true });
    await tick();
    expect(status()).toHaveTextContent('');
  });

  it('closes without a message when the student is already gone', async () => {
    const { log, student } = setup(1);
    const { ondeleted } = await openDialog(log, student);
    log.removeStudent(student.id);
    await click('Delete Student A');
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(ondeleted).not.toHaveBeenCalled();
  });
});
