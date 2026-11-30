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

function show(student: Student = sam) {
  const log = new StudentLog(createLogStorage(new MemoryStore()));
  return render(StudentScreen, {
    log,
    router: createRouter(window),
    student,
    notices: createNotices(),
  });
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
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    await fireEvent.click(screen.getByRole('button', { name: 'Download log for Excel (.csv)' }));
    expect(downloadStudentLog).toHaveBeenCalledWith(sam);
    expect(screen.getByRole('status')).toHaveTextContent(
      savedAsMessage('Safe-Hands-Log-Sam-2026-11-30.csv'),
    );
  });
});
