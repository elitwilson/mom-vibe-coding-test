import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import StudentsScreen from './StudentsScreen.svelte';
import { StudentLog } from '../domain/student-log';
import { createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import { createRouter } from '../navigation/router';
import { setViewportWide } from '../components/testing/match-media';
import type { Episode, Student } from '../domain/model';

const EXPLAINER =
  "Safe Hands Log keeps a simple record of a student's hitting and their use of replacement skills, so you can share a clear picture with their family.";

function episode(id: string, localDateTime: string): Episode {
  return { id, setting: 'recess', justBefore: 'U', hit: true, skill: '', localDateTime };
}
function student(id: string, label: string, episodes: Episode[] = []): Student {
  return { id, label, skills: ['Use words'], episodeDescription: 'd', episodes };
}
const plain = (s: string | null) => (s ?? '').replace(/[\u202f\u00a0]/g, ' ');

function show(students: Student[]) {
  const log = new StudentLog(createLogStorage(new MemoryStore()));
  const router = createRouter(window);
  return render(StudentsScreen, { log, router, students });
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
    expect(screen.getByRole('status')).toHaveTextContent(/stored in this browser/);
  });

  it('with no students shows the explanation and one add button, and no table or list', () => {
    show([]);
    expect(screen.getByText(EXPLAINER)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add your first student' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('columnheader')).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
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
    expect(rows.map((r) => within(r).getByRole('link').textContent)).toEqual([
      'amy',
      'Ben',
      'carl',
    ]);
    expect(plain(rows[0].textContent)).toContain('2 episodes');
    expect(plain(rows[0].textContent)).toContain('Nov 28, 2026, 10:15 AM');
    expect(plain(rows[1].textContent)).toContain('1 episode');
    expect(plain(rows[2].textContent)).toContain('0 episodes');
    expect(plain(rows[2].textContent)).toContain('No episodes yet');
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

  it('shows no More button while no row menu items exist', () => {
    show(roster);
    expect(screen.queryByRole('button', { name: /More actions/ })).toBeNull();
  });
});
