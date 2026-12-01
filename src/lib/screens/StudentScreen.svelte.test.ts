import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/svelte';
import StudentScreen from './StudentScreen.svelte';
import { StudentLog } from '../domain/student-log';
import { createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import { createRouter } from '../navigation/router';
import { createNotices } from './notice.svelte';
import { downloadStudentLog, savedAsMessage } from '../browser/download';
import type { Episode, Student } from '../domain/model';
import { formatLocalDateTime } from '../domain/student-summary';
import { outcomeText } from '../domain/episode-text';
import { JUST_BEFORE_LABELS, SETTING_LABELS } from '../domain/model';

const DOWNLOAD_NOTE =
  "The download includes recorded episodes, the teaching skills you've saved for this student, and the episode description from their staff recording sheet.";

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
  it('says what the CSV download contains beside the download button', () => {
    show();
    expect(screen.getByText(DOWNLOAD_NOTE)).toBeInTheDocument();
  });

  it('links to this student staff recording sheet screen', () => {
    show({ ...sam, id: 's/1' });
    expect(screen.getByRole('link', { name: 'Staff recording sheet' })).toHaveAttribute(
      'href',
      '#/students/s%2F1/staff-sheet',
    );
  });

  it('links to this student report ahead of the staff recording sheet in the same row', () => {
    show({ ...sam, id: 's/1' });
    const report = screen.getByRole('link', { name: 'Report' });
    expect(report).toHaveAttribute('href', '#/students/s%2F1/report');
    const sheet = screen.getByRole('link', { name: 'Staff recording sheet' });
    expect(report.parentElement).toBe(sheet.parentElement);
    expect(report.nextElementSibling).toBe(sheet);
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

function episode(id: string, localDateTime: string, over: Partial<Episode> = {}): Episode {
  return { id, setting: 'recess', justBefore: 'P', hit: true, skill: '', localDateTime, ...over };
}

describe('StudentScreen episode table', () => {
  const withEpisodes: Student = {
    ...sam,
    episodes: [
      episode('a', '2026-03-01T09:00'),
      episode('b', '2026-03-05T10:00', { setting: 'lunch', justBefore: 'D', skill: 'Use words' }),
      episode('c', '2026-03-03T08:00', { hit: false, skill: 'Use words' }),
    ],
  };

  it('lists episodes newest first by episode time, not by entry order', () => {
    show(withEpisodes);
    const headers = screen.getAllByRole('rowheader').map((h) => h.textContent?.trim());
    expect(headers).toEqual(
      ['2026-03-05T10:00', '2026-03-03T08:00', '2026-03-01T09:00'].map((t) =>
        formatLocalDateTime(t),
      ),
    );
  });

  it('shows the setting, just-before and outcome text of each episode in its row', () => {
    show(withEpisodes);
    const row = screen.getAllByRole('row')[1];
    expect(within(row).getByText(SETTING_LABELS.lunch)).toBeInTheDocument();
    expect(within(row).getByText(JUST_BEFORE_LABELS.D)).toBeInTheDocument();
    expect(
      within(row).getByText(outcomeText({ hit: true, skill: 'Use words' })),
    ).toBeInTheDocument();
  });

  it('labels the section Episodes', () => {
    show(withEpisodes);
    expect(screen.getByRole('heading', { level: 2, name: 'Episodes' })).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Episodes' })).toBeInTheDocument();
  });

  it('gives each row an Edit link named for its time and pointing at the encoded episode route', () => {
    const odd: Student = { ...sam, id: 's/1', episodes: [episode('e/1', '2026-03-01T09:00')] };
    show(odd);
    const link = screen.getByRole('link', {
      name: `Edit episode from ${formatLocalDateTime('2026-03-01T09:00')}`,
    });
    expect(link).toHaveAttribute('href', '#/students/s%2F1/episodes/e%2F1');
    expect(link).toHaveTextContent('Edit');
  });

  it('shows an empty message and no Episodes table when there are no episodes', () => {
    show(sam);
    expect(screen.getByText('No episodes recorded yet.')).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: 'Episodes' })).toBeNull();
    expect(screen.queryByRole('list', { name: 'Episodes' })).toBeNull();
  });
});
