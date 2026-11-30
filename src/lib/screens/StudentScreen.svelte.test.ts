import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/svelte';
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
  it('downloads this student and reports the saved file name in the status line', async () => {
    show();
    expect(screen.getByRole('status').textContent).toBe('');
    await fireEvent.click(screen.getByRole('button', { name: 'Download log for Excel (.csv)' }));
    expect(downloadStudentLog).toHaveBeenCalledWith(sam);
    expect(screen.getByRole('status')).toHaveTextContent(
      savedAsMessage('Safe-Hands-Log-Sam-2026-11-30.csv'),
    );
  });
  it('offers Record an episode as a primary link to this student record screen', () => {
    show();
    const link = screen.getByRole('link', { name: 'Record an episode' });
    expect(link).toHaveAttribute('href', '#/students/s1/record');
    expect(link.classList).toContain('bg-primary');
  });

  it('lists Skills, Download log for Excel and Delete student in that order in the management area', () => {
    show();
    const skills = screen.getByRole('link', { name: 'Skills' });
    const names = [skills, ...screen.getAllByRole('button')]
      .map((e) => e.textContent?.trim())
      .filter((t) => t !== 'Dismiss');
    expect(names).toEqual(['Skills', 'Download log for Excel (.csv)', 'Delete student']);
  });

  it('styles Delete student as a secondary danger button and sets it apart from the other controls', () => {
    show();
    const del = screen.getByRole('button', { name: 'Delete student' });
    expect(del.classList).toContain('border-danger');
    expect(del.classList).not.toContain('bg-danger');
    const skills = screen.getByRole('link', { name: 'Skills' });
    const download = screen.getByRole('button', { name: 'Download log for Excel (.csv)' });
    expect(skills.parentElement).toBe(download.parentElement);
    expect(del.parentElement).not.toBe(skills.parentElement);
    expect(del.parentElement).toBe(skills.parentElement!.parentElement);
  });

  it('shows the status line on its own line below the management buttons', () => {
    show();
    const status = screen.getByRole('status');
    const row = screen.getByRole('button', { name: 'Delete student' }).parentElement!;
    expect(row.contains(status)).toBe(false);
    expect(row.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('keeps the delete confirmation button solid danger', async () => {
    show();
    await fireEvent.click(screen.getByRole('button', { name: 'Delete student' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Sam?' });
    const confirm = within(dialog).getByRole('button', { name: /^Delete Sam/ });
    expect(confirm.classList).toContain('bg-danger');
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
