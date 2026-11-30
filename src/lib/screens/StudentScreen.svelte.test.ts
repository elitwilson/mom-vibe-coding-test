import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import StudentScreen from './StudentScreen.svelte';
import { StudentLog } from '../domain/student-log';
import { createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import { createRouter } from '../navigation/router';
import { createNotices } from './notice.svelte';
import { downloadStudentLog, savedAsMessage } from '../browser/download';
import type { Student } from '../domain/model';

vi.mock('../browser/download', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../browser/download')>()),
  downloadStudentLog: vi.fn(() => 'Safe-Hands-Log-Sam-2026-11-30.csv'),
}));

const sam: Student = {
  id: 's1',
  label: 'Sam',
  skills: ['Use words'],
  episodeDescription: 'd',
  episodes: [],
};

function show(student: Student = sam, store = new MemoryStore()) {
  const log = new StudentLog(createLogStorage(store));
  log.addStudent(student);
  const router = createRouter(window);
  const replace = vi.spyOn(router, 'replace').mockImplementation(() => {});
  const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  const notices = createNotices();
  const view = render(StudentScreen, { log, router, student, notices });
  return { ...view, log, replace, navigate, notices };
}

describe('StudentScreen', () => {
  it('puts the Download log for Excel button after Skills in the management area', () => {
    show();
    const skills = screen.getByRole('link', { name: 'Skills' });
    const download = screen.getByRole('button', { name: 'Download log for Excel (.csv)' });
    expect(
      skills.compareDocumentPosition(download) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('downloads this student and reports the saved file name in the status line', async () => {
    show();
    expect(screen.getByRole('status').textContent).toBe('');
    await fireEvent.click(screen.getByRole('button', { name: 'Download log for Excel (.csv)' }));
    expect(downloadStudentLog).toHaveBeenCalledWith(sam);
    expect(screen.getByRole('status')).toHaveTextContent(
      savedAsMessage('Safe-Hands-Log-Sam-2026-11-30.csv'),
    );
  });
  it('lists Skills, Download log for Excel and Delete student in that order in the management area', () => {
    show();
    const skills = screen.getByRole('link', { name: 'Skills' });
    const names = [skills, ...screen.getAllByRole('button')]
      .map((e) => e.textContent?.trim())
      .filter((t) => t !== 'Dismiss');
    expect(names).toEqual(['Skills', 'Download log for Excel (.csv)', 'Delete student']);
  });

  it('opens the delete dialog from the Delete student button', async () => {
    show();
    await fireEvent.click(screen.getByRole('button', { name: 'Delete student' }));
    expect(screen.getByRole('dialog', { name: 'Delete Sam?' })).toBeInTheDocument();
  });

  it('on a successful delete shows the notice and replaces the route with home, both before the click handler returns', async () => {
    const { log, replace, navigate, notices } = show();
    await fireEvent.click(screen.getByRole('button', { name: 'Delete student' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Delete Sam' }));
    expect(log.students).toEqual([]);
    expect(notices.current).toBe('Sam was deleted.');
    expect(replace).toHaveBeenCalledWith({ name: 'home' });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('shows no notice and does not leave the page when the save fails', async () => {
    const store = new MemoryStore();
    const { log, replace, navigate, notices } = show(sam, store);
    await fireEvent.click(screen.getByRole('button', { name: 'Delete student' }));
    store.failWrites = true;
    await fireEvent.click(screen.getByRole('button', { name: 'Delete Sam' }));
    expect(log.students).toHaveLength(1);
    expect(notices.current).toBeNull();
    expect(replace).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});
