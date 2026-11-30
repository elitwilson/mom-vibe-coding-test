import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import App from './App.svelte';
import { StudentLog } from './lib/domain/student-log';
import { STORAGE_KEY, createLogStorage } from './lib/domain/storage';
import { MemoryStore } from './lib/domain/testing/memory-store';
import { createRouter, type Router } from './lib/navigation/router';
import type { Student } from './lib/domain/model';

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
      .filter((a) => a.getAttribute('href')?.startsWith('#/students/'));
    expect(studentLinks).toHaveLength(0);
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
