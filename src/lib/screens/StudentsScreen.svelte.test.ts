import { describe, it, expect, vi } from 'vitest';
import { tick } from 'svelte';
import { render, screen, within, fireEvent, waitFor } from '@testing-library/svelte';
import StudentsScreen from './StudentsScreen.svelte';
import { StudentLog } from '../domain/student-log';
import { createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import { createRouter } from '../navigation/router';
import { createNotices } from './notice.svelte';
import { setViewportWide } from '../components/testing/match-media';
import type { Episode, Student } from '../domain/model';
import { downloadStudentLog, savedAsMessage } from '../browser/download';

const DOWNLOAD_NOTE =
  "The download includes recorded episodes, the teaching skills you've saved for this student, and the episode description from their staff recording sheet.";

vi.mock('../browser/download', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../browser/download')>()),
  downloadStudentLog: vi.fn(() => 'Safe-Hands-Log-Ben-2026-11-30.csv'),
}));

const statusTexts = () => screen.getAllByRole('status').map((e) => e.textContent);

const EXPLAINER =
  "Safe Hands Log keeps a simple record of a student's hitting and their use of replacement skills, so you can share a clear picture with their family.";

function episode(id: string, localDateTime: string): Episode {
  return { id, setting: 'recess', justBefore: 'U', hit: true, skill: '', localDateTime };
}
function student(id: string, label: string, episodes: Episode[] = []): Student {
  return { id, label, skills: ['Use words'], episodeDescription: 'd', episodes };
}
const plain = (s: string | null) => (s ?? '').replace(/[\u202f\u00a0]/g, ' ');

function show(students: Student[], store = new MemoryStore()) {
  const log = new StudentLog(createLogStorage(store));
  for (const s of students) log.addStudent(s);
  const router = createRouter(window);
  const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  const notices = createNotices();
  const view = render(StudentsScreen, { log, router, students, notices });
  return { ...view, log, router, navigate, notices };
}

async function addStudentThroughDialog(label: string) {
  await fireEvent.input(screen.getByLabelText('New student label'), { target: { value: label } });
  const form = (screen.getByLabelText('New student label') as HTMLInputElement).form!;
  await fireEvent.submit(form);
  await tick();
}

const roster = [
  student('c', 'carl'),
  student('a', 'amy', [episode('1', '2026-11-28T10:15'), episode('2', '2026-11-20T09:00')]),
  student('b', 'Ben', [episode('3', '2026-11-01T08:00')]),
];

describe('StudentsScreen', () => {
  it('shows the Students heading and the storage status', () => {
    show([]);
    expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
    expect(screen.getByText(/stored in this browser/)).toBeInTheDocument();
  });

  const follows = (a: Element, b: Element) =>
    !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

  it('puts the storage statement after the student list, below the action status line', () => {
    show(roster);
    const storage = screen.getByText(/stored in this browser/);
    const actionStatus = screen.getAllByRole('status').find((s) => s !== storage)!;
    expect(follows(actionStatus, screen.getByRole('table'))).toBe(true);
    expect(follows(screen.getByRole('table'), storage)).toBe(true);
  });

  it('puts the storage statement after the add-first-student button when there are no students', () => {
    show([]);
    const add = screen.getByRole('button', { name: 'Add your first student' });
    expect(follows(add, screen.getByText(/stored in this browser/))).toBe(true);
  });

  it('with no students shows the explanation and one add button, and no table or list', () => {
    show([]);
    expect(screen.getByText(EXPLAINER)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add your first student' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('columnheader')).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('with no students offers a link to the sample report beside the add button', () => {
    show([]);
    const link = screen.getByRole('link', { name: 'See a sample report' });
    expect(link).toHaveAttribute('href', '#/sample-report');
    expect(link.parentElement).toBe(
      screen.getByRole('button', { name: 'Add your first student' }).parentElement,
    );
  });

  it('with students shows no sample report link', () => {
    show(roster);
    expect(screen.queryByRole('link', { name: 'See a sample report' })).toBeNull();
  });

  it('with students hides the empty-state explanation and add button', () => {
    show(roster);
    expect(screen.queryByText(EXPLAINER)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add your first student' })).toBeNull();
  });

  it('lists students in case-insensitive label order with count and last-episode text', () => {
    show(roster);
    const table = screen.getByRole('table', { name: 'Students' });
    const rows = within(table).getAllByRole('row').slice(1);
    const studentLink = (r: HTMLElement) =>
      within(r)
        .getAllByRole('link')
        .find((a) => /^#\/students\/[^/]+$/.test(a.getAttribute('href') ?? ''))!;
    expect(rows.map((r) => studentLink(r).textContent)).toEqual(['amy', 'Ben', 'carl']);
    expect(plain(rows[0].textContent)).toContain('2 episodes');
    expect(plain(rows[0].textContent)).toContain('Sat, Nov 28, 2026, 10:15 AM');
    expect(plain(rows[1].textContent)).toContain('1 episode');
    expect(plain(rows[2].textContent)).toContain('0 episodes');
    expect(plain(rows[2].textContent)).toContain('No episodes yet');
  });

  it('gives every row a Record an episode link to that student record screen', () => {
    show(roster);
    expect(screen.getAllByRole('link', { name: /^Record an episode for / })).toHaveLength(3);
    const link = screen.getByRole('link', { name: 'Record an episode for Ben' });
    expect(link).toHaveAttribute('href', '#/students/b/record');
    expect(link).toHaveTextContent('Record an episode');
  });

  it('gives every row a Report link to that student report right after its Record an episode link', () => {
    show(roster);
    expect(screen.getAllByRole('link', { name: /^Report for / })).toHaveLength(3);
    const link = screen.getByRole('link', { name: 'Report for Ben' });
    expect(link).toHaveAttribute('href', '#/students/b/report');
    expect(link).toHaveTextContent(/^Report$/);
    const record = screen.getByRole('link', { name: 'Record an episode for Ben' });
    const row = link.closest('li, tr')!;
    const rowLinks = within(row as HTMLElement)
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'));
    expect(rowLinks.indexOf(record.getAttribute('href')!) + 1).toBe(
      rowLinks.indexOf(link.getAttribute('href')!),
    );
  });

  it('shows a table with Student, Episodes, Last episode and Actions headers on a wide screen', () => {
    show(roster);
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(headers).toEqual(['Student', 'Episodes', 'Last episode', 'Actions']);
  });

  it('shows a list of rows named Students and no table on a phone screen', () => {
    setViewportWide(false);
    show(roster);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('list', { name: 'Students' })).toBeInTheDocument();
  });

  it('links each label to its student route with the id URI-encoded', () => {
    show([student('a/b', 'Sam')]);
    expect(screen.getByRole('link', { name: 'Sam' })).toHaveAttribute('href', '#/students/a%2Fb');
  });

  it('opens the add dialog from the header Add student button when students exist', async () => {
    show(roster);
    await fireEvent.click(screen.getByRole('button', { name: 'Add student' }));
    await tick();
    expect(screen.getByRole('dialog', { name: 'Add a student' })).toBeInTheDocument();
  });

  it('opens the add dialog from Add your first student and shows no header Add student button when empty', async () => {
    show([]);
    expect(screen.queryByRole('button', { name: 'Add student' })).toBeNull();
    await fireEvent.click(screen.getByRole('button', { name: 'Add your first student' }));
    await tick();
    expect(screen.getByRole('dialog', { name: 'Add a student' })).toBeInTheDocument();
  });

  it('gives every row a More actions button whose Skills item navigates to that student skills screen', async () => {
    const { navigate } = show(roster);
    expect(screen.getAllByRole('button', { name: /^More actions for / })).toHaveLength(3);
    await fireEvent.click(screen.getByRole('button', { name: 'More actions for Ben' }));
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Skills' }));
    expect(navigate).toHaveBeenCalledWith({ name: 'skills', studentId: 'b' });
  });

  it('navigates to that student staff sheet screen from the row More menu Staff recording sheet item', async () => {
    const { navigate } = show(roster);
    await fireEvent.click(screen.getByRole('button', { name: 'More actions for Ben' }));
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Staff recording sheet' }));
    expect(navigate).toHaveBeenCalledWith({ name: 'staff-sheet', studentId: 'b' });
  });

  it('after a successful add shows the added notice and navigates to the new student skills screen', async () => {
    const { log, navigate, notices } = show(roster);
    await fireEvent.click(screen.getByRole('button', { name: 'Add student' }));
    await tick();
    await addStudentThroughDialog('Student A');
    const added = log.students.find((s) => s.label === 'Student A')!;
    expect(notices.current).toBe('Student A added.');
    expect(navigate).toHaveBeenCalledWith({ name: 'skills', studentId: added.id });
  });

  it('words the notice for the session when the add could not be saved', async () => {
    const store = new MemoryStore();
    const { navigate, notices } = show([], store);
    store.failWrites = true;
    await fireEvent.click(screen.getByRole('button', { name: 'Add your first student' }));
    await tick();
    await addStudentThroughDialog('Student A');
    expect(notices.current).toBe('Student A added for this session.');
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('lists Skills, Staff recording sheet, Download log for Excel, then Delete in a row More menu and downloads that student', async () => {
    show(roster);
    await fireEvent.click(screen.getByRole('button', { name: 'More actions for Ben' }));
    expect(screen.getAllByRole('menuitem').map((i) => i.textContent?.trim())).toEqual([
      'Skills',
      'Staff recording sheet',
      'Download log for Excel (.csv)',
      'Delete',
    ]);
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Download log for Excel (.csv)' }));
    expect(downloadStudentLog).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }));
    expect(statusTexts()).toContain(
      `${savedAsMessage('Safe-Hands-Log-Ben-2026-11-30.csv')} ${DOWNLOAD_NOTE}`,
    );
  });

  it('offers the download for a student with no episodes', async () => {
    show([student('z', 'Zed')]);
    await fireEvent.click(screen.getByRole('button', { name: 'More actions for Zed' }));
    await fireEvent.click(screen.getByRole('menuitem', { name: 'Download log for Excel (.csv)' }));
    expect(downloadStudentLog).toHaveBeenCalledWith(expect.objectContaining({ id: 'z' }));
  });

  it('keeps a status line in the page before anything has been downloaded', () => {
    show(roster);
    expect(statusTexts()).toContain('');
  });

  it.each([
    ['no students', [] as Student[]],
    ['students', roster],
  ])('shows the Restore from a downloaded file button with %s', (_name, students) => {
    show(students);
    expect(
      screen.getByRole('button', { name: 'Restore from a downloaded file' }),
    ).toBeInTheDocument();
  });

  it('shows a restore result in the status line', async () => {
    const { container } = show([]);
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await fireEvent.change(input, {
      target: { files: [new File(['hello,world'], 'x.csv', { type: 'text/csv' })] },
    });
    await waitFor(() =>
      expect(statusTexts()).toContain('Choose a log downloaded from Safe Hands Log.'),
    );
  });
  describe('deleting a student from a row', () => {
    // The screen's students prop follows the log, as App passes it.
    function showLive(students: Student[]) {
      const shown = show(students);
      shown.log.subscribe((snapshot) => void shown.rerender({ students: snapshot.students }));
      return shown;
    }
    async function chooseDelete(label: string) {
      await fireEvent.click(screen.getByRole('button', { name: `More actions for ${label}` }));
      await fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
      await tick();
    }

    it('opens the delete dialog for the row whose menu item was chosen', async () => {
      show(roster);
      await chooseDelete('Ben');
      expect(screen.getByRole('dialog', { name: 'Delete Ben?' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    });

    it('removes the row, reports it in the status line and focuses the first remaining student link', async () => {
      const { log } = showLive(roster);
      await chooseDelete('Ben');
      await fireEvent.click(screen.getByRole('button', { name: 'Delete Ben' }));
      await waitFor(() => expect(log.students.map((s) => s.id)).toEqual(['c', 'a']));
      await waitFor(() => expect(statusTexts()).toContain('Ben was deleted.'));
      expect(screen.queryByRole('link', { name: 'Ben' })).toBeNull();
      expect(screen.queryByRole('dialog')).toBeNull();
      await waitFor(() => expect(screen.getByRole('link', { name: 'amy' })).toHaveFocus());
    });

    it('shows the empty state with the deleted message and focuses the Students heading after the last student goes', async () => {
      showLive([student('z', 'Zed')]);
      await chooseDelete('Zed');
      await fireEvent.click(screen.getByRole('button', { name: 'Delete Zed' }));
      await waitFor(() => expect(screen.getByText(EXPLAINER)).toBeInTheDocument());
      await waitFor(() => expect(statusTexts()).toContain('Zed was deleted.'));
      await waitFor(() =>
        expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toHaveFocus(),
      );
    });

    it('keeps the student listed and shows no deleted message when the save fails', async () => {
      const store = new MemoryStore();
      const { log } = show(roster, store);
      await chooseDelete('Ben');
      store.failWrites = true;
      await fireEvent.click(screen.getByRole('button', { name: 'Delete Ben' }));
      expect(screen.getByRole('dialog', { name: 'Delete Ben?' })).toBeInTheDocument();
      expect(log.students.some((s) => s.id === 'b')).toBe(true);
      expect(statusTexts()).not.toContain('Ben was deleted.');
    });
  });
});
