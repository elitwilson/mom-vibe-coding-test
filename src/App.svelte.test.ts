import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import App from './App.svelte';
import { StudentLog } from './lib/domain/student-log';
import { STORAGE_KEY, createLogStorage } from './lib/domain/storage';
import { MemoryStore } from './lib/domain/testing/memory-store';
import { createRouter, type Router } from './lib/navigation/router';
import type { Episode, Student } from './lib/domain/model';
import { formatLocalDateTime } from './lib/domain/student-summary';

const BANNER = 'Changes made in another Safe Hands Log window are now shown here.';

function student(id: string, label: string): Student {
  return { id, label, skills: ['Use words'], episodeDescription: 'd', episodes: [] };
}
function record(students: Student[]): string {
  return JSON.stringify({ schemaVersion: 1, students });
}

let router: Router | undefined;

function open(students: Student[], hash = '#/') {
  window.location.hash = hash;
  const store = new MemoryStore();
  store.seed(STORAGE_KEY, record(students));
  const log = new StudentLog(createLogStorage(store));
  router = createRouter(window);
  render(App, { log, router });
  return { log, store, router };
}

afterEach(() => {
  router?.destroy();
  router = undefined;
  window.location.hash = '#/';
  document.title = '';
});

const sam = student('s1', 'Sam');
const amy = student('s2', 'Amy');

describe('App routing', () => {
  it('shows the Students screen on home with the matching document title', () => {
    open([sam]);
    expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
    expect(document.title).toBe('Students – Safe Hands Log');
  });

  it('shows the student page for a known id, with title, back link and no student switcher', () => {
    open([sam, amy], '#/students/s1');
    expect(screen.getByRole('heading', { level: 1, name: 'Sam' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to students' })).toHaveAttribute('href', '#/');
    expect(document.title).toBe('Sam – Safe Hands Log');
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(document.querySelector('select')).toBeNull();
    const studentLinks = screen
      .queryAllByRole('link')
      .filter((a) => /^#\/students\/[^/]+$/.test(a.getAttribute('href') ?? ''));
    expect(studentLinks).toHaveLength(0);
  });

  it('shows the record screen for a known id, with its title and back link', () => {
    open([sam, amy], '#/students/s1/record');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Record an episode for Sam' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Sam' })).toHaveAttribute(
      'href',
      '#/students/s1',
    );
    expect(document.title).toBe('Record an episode for Sam – Safe Hands Log');
  });

  it('falls back to home and rewrites the address when the record route student is unknown', () => {
    open([sam], '#/students/missing/record');
    expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });

  it('falls back to home and rewrites the address when the student id is unknown', () => {
    open([sam], '#/students/missing');
    expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });

  it('returns home when the open student disappears after an other-window reload', async () => {
    const { log, store } = open([sam, amy], '#/students/s1');
    store.seed(STORAGE_KEY, record([amy]));
    log.reloadFromOtherWindow();
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument(),
    );
    expect(window.location.hash).toBe('#/');
  });

  it('moves focus to the new h1 and updates the title when the route changes after load', async () => {
    const { router } = open([sam]);
    await router.navigate({ name: 'student', studentId: 's1' });
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Sam' })).toHaveFocus(),
    );
    expect(document.title).toBe('Sam – Safe Hands Log');
  });

  it('does not steal focus on first render', () => {
    open([sam]);
    expect(document.body).toHaveFocus();
  });
});

const ep: Episode = {
  id: 'e1',
  setting: 'recess',
  justBefore: 'P',
  hit: true,
  skill: '',
  localDateTime: '2026-03-01T09:00',
};
const samWithEpisode: Student = { ...sam, episodes: [ep] };

describe('App episode route', () => {
  it('sets the edit document title for a known student and episode', () => {
    open([samWithEpisode], '#/students/s1/episodes/e1');
    expect(document.title).toBe('Edit episode for Sam – Safe Hands Log');
    expect(window.location.hash).toBe('#/students/s1/episodes/e1');
  });

  it('falls back to home and rewrites the address when the student is unknown', () => {
    open([samWithEpisode], '#/students/missing/episodes/e1');
    expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });

  it('falls back to the student page when the episode is unknown on a deep link', () => {
    open([samWithEpisode], '#/students/s1/episodes/nope');
    expect(screen.getByRole('heading', { level: 1, name: 'Sam' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/students/s1');
  });

  it('falls back to the student page when the episode is unknown after in-app navigation', async () => {
    const { router } = open([samWithEpisode], '#/students/s1');
    await router.navigate({ name: 'episode', studentId: 's1', episodeId: 'nope' });
    await waitFor(() => expect(window.location.hash).toBe('#/students/s1'));
    expect(screen.getByRole('heading', { level: 1, name: 'Sam' })).toBeInTheDocument();
  });

  it('keeps the edit screen open when its episode is deleted while it is open', async () => {
    const { log } = open([samWithEpisode], '#/students/s1/episodes/e1');
    log.deleteEpisode('s1', 'e1');
    await tick();
    expect(window.location.hash).toBe('#/students/s1/episodes/e1');
    expect(document.title).toBe('Edit episode for Sam – Safe Hands Log');
    expect(screen.getByRole('link', { name: 'Back to Sam' })).toBeInTheDocument();
  });
});

describe('App editing an episode', () => {
  const later: Episode = { ...ep, id: 'e2', localDateTime: '2026-03-03T09:00' };
  const withTwo: Student = { ...sam, episodes: [ep, later] };

  it('titles the edit screen for the student', () => {
    open([samWithEpisode], '#/students/s1/episodes/e1');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Edit episode for Sam' }),
    ).toBeInTheDocument();
  });

  it('moves focus to the edit screen heading when navigating to it from the student page', async () => {
    const { router } = open([samWithEpisode], '#/students/s1');
    await router.navigate({ name: 'episode', studentId: 's1', episodeId: 'e1' });
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Edit episode for Sam' })).toHaveFocus(),
    );
  });

  it('reports the episode gone on Save changes after another window deleted it, writing nothing', async () => {
    const { log } = open([samWithEpisode], '#/students/s1/episodes/e1');
    log.deleteEpisode('s1', 'e1');
    await tick();
    const before = JSON.stringify(log.students);
    await fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getAllByRole('status')[0]).toHaveTextContent(
      'That episode is no longer in this log.',
    );
    expect(JSON.stringify(log.students)).toBe(before);
    expect(window.location.hash).toBe('#/students/s1/episodes/e1');
  });

  it('moves a re-timed episode to its new place in the table and shows the saved notice', async () => {
    open([withTwo], '#/students/s1');
    const when = () => screen.getAllByRole('rowheader').map((h) => h.textContent?.trim());
    expect(when()).toEqual([
      formatLocalDateTime('2026-03-03T09:00'),
      formatLocalDateTime('2026-03-01T09:00'),
    ]);
    await fireEvent.click(
      screen.getByRole('link', {
        name: `Edit episode from ${formatLocalDateTime('2026-03-01T09:00')}`,
      }),
    );
    await fireEvent.click(await screen.findByRole('button', { name: 'Change time' }));
    await fireEvent.input(screen.getByLabelText('Episode date and time'), {
      target: { value: '2026-03-09T09:00' },
    });
    await fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Sam' })).toBeInTheDocument(),
    );
    expect(when()).toEqual([
      formatLocalDateTime('2026-03-09T09:00'),
      formatLocalDateTime('2026-03-03T09:00'),
    ]);
    expect(screen.getByText(/^Changes saved for Sam · /)).toBeInTheDocument();
  });
});

describe('App shell', () => {
  it('shows the product name in a header outside the h1 and a single main landmark', () => {
    open([sam]);
    const header = screen.getAllByRole('banner')[0];
    expect(header).toHaveTextContent('Safe Hands Log');
    expect(header.querySelector('h1, a')).toBeNull();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', { level: 1, name: 'Students' }),
    );
  });

  it('aligns the header text with the page content column by sharing the main column width rules', () => {
    open([sam]);
    const text = screen.getByText('Safe Hands Log');
    const column = text.parentElement!;
    expect(column.tagName).not.toBe('HEADER');
    expect(column.classList).toContain('mx-auto');
    expect(column.classList).toContain('max-w-5xl');
    expect(column.classList).toContain('px-4');
  });

  it('shows no other-window banner until another window changes the data', () => {
    open([sam]);
    expect(screen.queryByText(BANNER)).toBeNull();
  });

  it('shows the banner with the reloaded students and removes it on Dismiss', async () => {
    const { log, store } = open([sam]);
    store.seed(STORAGE_KEY, record([sam, amy]));
    log.reloadFromOtherWindow();
    await tick();
    expect(screen.getByText(BANNER)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Amy' })).toBeInTheDocument();

    await fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    await tick();
    expect(screen.queryByText(BANNER)).toBeNull();
    expect(log.updatedFromAnotherWindow).toBe(false);
    expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toHaveFocus();
  });

  it('shows the banner on a student page too', async () => {
    const { log, store } = open([sam], '#/students/s1');
    store.seed(STORAGE_KEY, record([{ ...sam, label: 'Sam' }]));
    log.reloadFromOtherWindow();
    await tick();
    expect(screen.getByText(BANNER)).toBeInTheDocument();
  });
});

describe('App staff sheet route', () => {
  it('shows the staff sheet screen with its document title for a known student', () => {
    open([sam], '#/students/s1/staff-sheet');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Staff recording sheet for Sam' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Staff recording sheet for Sam – Safe Hands Log');
  });

  it('falls back to home and rewrites the address when the staff sheet route names an unknown student', () => {
    open([sam], '#/students/missing/staff-sheet');
    expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });
});

describe('App report route', () => {
  it('shows the report screen with its document title for a known student', () => {
    open([sam], '#/students/s1/report');
    expect(screen.getByRole('heading', { level: 1, name: 'Report for Sam' })).toBeInTheDocument();
    expect(document.title).toBe('Report for Sam – Safe Hands Log');
  });

  it('falls back to home and rewrites the address when the report route names an unknown student', () => {
    open([sam], '#/students/missing/report');
    expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });

  it('shows the pretend log report with its status, back link and title when there are no students', () => {
    open([], '#/sample-report');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Report for Pretend student' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('Showing a pretend log.');
    expect(screen.getByRole('link', { name: 'Back to students' })).toHaveAttribute('href', '#/');
    expect(document.title).toBe('Report for Pretend student – Safe Hands Log');
    expect(window.location.hash).toBe('#/sample-report');
  });

  it('shows the pretend log report even when real students exist', () => {
    open([sam], '#/sample-report');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Report for Pretend student' }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe('#/sample-report');
  });

  it('feeds the pretend episodes through the real report screen', () => {
    open([], '#/sample-report');
    expect(screen.getByText('Logged episodes').parentElement).toHaveTextContent('8');
    expect(screen.getByLabelText('From')).toHaveValue('2026-11-16');
  });

  it('leaves stored data untouched while the sample report is shown', () => {
    const { log, store } = open([], '#/sample-report');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Report for Pretend student' }),
    ).toBeInTheDocument();
    expect(store.raw(STORAGE_KEY)).toBe(record([]));
    let students: readonly Student[] | undefined;
    log.subscribe((next) => (students = next.students))();
    expect(students).toEqual([]);
  });
});

describe('App skills route', () => {
  it('shows the Skills screen with its document title for a known student', () => {
    open([sam], '#/students/s1/skills');
    expect(screen.getByRole('heading', { level: 1, name: 'Skills for Sam' })).toBeInTheDocument();
    expect(document.title).toBe('Skills for Sam – Safe Hands Log');
  });

  it('falls back to home and rewrites the address when the skills route names an unknown student', () => {
    open([sam], '#/students/missing/skills');
    expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });

  it('returns home when the student on the Skills screen disappears after an other-window reload', async () => {
    const { log, store } = open([sam, amy], '#/students/s1/skills');
    store.seed(STORAGE_KEY, record([amy]));
    log.reloadFromOtherWindow();
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument(),
    );
    expect(window.location.hash).toBe('#/');
  });

  it('links to Skills from the student page', () => {
    open([sam], '#/students/s1');
    expect(screen.getByRole('link', { name: 'Skills' })).toHaveAttribute(
      'href',
      '#/students/s1/skills',
    );
  });
});

async function addStudentA(students: Student[] = []) {
  const view = open(students);
  const openButton =
    students.length > 0
      ? screen.getByRole('button', { name: 'Add student' })
      : screen.getByRole('button', { name: 'Add your first student' });
  await fireEvent.click(openButton);
  await tick();
  const field = screen.getByLabelText('New student label') as HTMLInputElement;
  await fireEvent.input(field, { target: { value: 'Student A' } });
  await fireEvent.submit(field.form!);
  await waitFor(() => expect(window.location.hash).toMatch(/^#\/students\/.+\/skills$/));
  return view;
}

describe('App add-student flow and notices', () => {
  it('lands on the new student Skills screen showing the added notice with the default skills', async () => {
    await addStudentA();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Skills for Student A' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Student A added.')).toBeInTheDocument();
    expect(
      (['Skill 1', 'Skill 2', 'Skill 3', 'Skill 4'] as const).map(
        (n) => (screen.getByLabelText(n) as HTMLInputElement).value,
      ),
    ).toEqual(['Use words', 'Take deep breaths', 'Walk away', 'Ask for help']);
  });

  it('removes the notice when it is dismissed and moves focus to the heading', async () => {
    await addStudentA();
    await screen.findByText('Student A added.');
    const banner = screen.getByText('Student A added.').closest('[role="status"]')!;
    expect(banner).toContainElement(screen.getByRole('button', { name: 'Dismiss' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    await tick();
    expect(screen.queryByText('Student A added.')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('removes the notice when the teacher moves on, and leaves the default skills saved', async () => {
    const { log } = await addStudentA();
    await screen.findByText('Student A added.');
    await fireEvent.click(screen.getByRole('link', { name: 'Back to Student A' }));
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Student A' })).toBeInTheDocument(),
    );
    expect(screen.queryByText('Student A added.')).toBeNull();
    expect(log.students[0].skills).toEqual([
      'Use words',
      'Take deep breaths',
      'Walk away',
      'Ask for help',
    ]);
  });

  it('removes the notice and shows the save message when skills are saved', async () => {
    await addStudentA();
    await screen.findByText('Student A added.');
    await fireEvent.click(screen.getByRole('button', { name: 'Save skill labels' }));
    await tick();
    expect(screen.queryByText('Student A added.')).toBeNull();
    expect(screen.getByText('Skill labels saved for Student A.')).toBeInTheDocument();
  });

  it('adds from the header action when students already exist', async () => {
    await addStudentA([sam]);
    expect(await screen.findByText('Student A added.')).toBeInTheDocument();
  });
});

describe('App deleting a student from the student page', () => {
  async function deleteSam() {
    const view = open([sam, amy], '#/students/s1');
    await fireEvent.click(screen.getByRole('button', { name: 'Delete student' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Delete Sam' }));
    await tick();
    return view;
  }

  it('lands on the students list at #/ with the deleted notice and the student gone', async () => {
    const { log } = await deleteSam();
    expect(screen.getByRole('heading', { level: 1, name: 'Students' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
    expect(screen.getByText('Sam was deleted.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sam' })).toBeNull();
    expect(log.students.map((s) => s.id)).toEqual(['s2']);
  });

  it('removes the deleted notice after a later route change', async () => {
    const { router } = await deleteSam();
    await router.navigate({ name: 'student', studentId: 's2' });
    await tick();
    expect(screen.queryByText('Sam was deleted.')).toBeNull();
  });
});
