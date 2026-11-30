import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import SkillsScreen from './SkillsScreen.svelte';
import { StudentLog } from '../domain/student-log';
import { createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import { createRouter } from '../navigation/router';
import { createNotices } from './notice.svelte';
import { SUGGESTED_SKILLS } from '../domain/student-setup';
import type { Student } from '../domain/model';

function student(id: string, label: string, skills: string[]): Student {
  return { id, label, skills, episodeDescription: 'd', episodes: [] };
}

function show(skills = ['Use words', 'Walk away'], store = new MemoryStore()) {
  const log = new StudentLog(createLogStorage(store));
  const sam = student('s1', 'Student A', skills);
  log.addStudent(sam);
  const notices = createNotices();
  const router = createRouter(window);
  const view = render(SkillsScreen, { log, router, student: sam, notices });
  return { ...view, log, notices, store, router, sam };
}

const inputs = () =>
  [1, 2, 3, 4].map((n) => screen.getByLabelText(`Skill ${n}`) as HTMLInputElement);
const values = () => inputs().map((i) => i.value);
const statusLine = () =>
  screen
    .getAllByRole('status')
    .find((el) => !/stored in this browser|could not save/.test(el.textContent ?? ''))!;
async function fill(vals: string[]) {
  for (const [i, input] of inputs().entries())
    await fireEvent.input(input, { target: { value: vals[i] ?? '' } });
}
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save skill labels' }));

describe('SkillsScreen', () => {
  it('shows the heading, back link, intro, storage status and the student skills in four fields', () => {
    const { sam } = show();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Skills for Student A' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Student A' })).toHaveAttribute(
      'href',
      `#/students/${sam.id}`,
    );
    expect(
      screen.getByText(
        'Enter one to four skills the student is working on. Leave unused fields blank.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/stored in this browser/)).toBeInTheDocument();
    expect(values()).toEqual(['Use words', 'Walk away', '', '']);
  });

  it('puts the storage statement after the form, below the Save skill labels button and its status line', () => {
    show();
    const storage = screen.getByText(/stored in this browser/);
    const form = screen.getByRole('button', { name: 'Save skill labels' }).closest('form')!;
    expect(form.contains(storage)).toBe(false);
    expect(form.compareDocumentPosition(storage) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('offers the suggested skills through one shared datalist and limits each field to 40 characters', () => {
    show();
    const list = document.querySelector('datalist#suggested-skills')!;
    expect(Array.from(list.querySelectorAll('option'), (o) => o.value)).toEqual([
      ...SUGGESTED_SKILLS,
    ]);
    for (const input of inputs()) {
      expect(input).toHaveAttribute('list', 'suggested-skills');
      expect(input).toHaveAttribute('maxlength', '40');
    }
  });

  it('has an empty status line when it opens', () => {
    show();
    expect(statusLine()).toHaveTextContent('');
  });

  it('clears any shell notice when the form is submitted', async () => {
    const { notices } = show();
    notices.show('Student A added.');
    await save();
    expect(notices.current).toBeNull();
  });

  it('saves trimmed skills with blanks dropped and re-shows them compacted', async () => {
    const { log } = show();
    await fill(['', ' Step away ', '', 'Ask for help']);
    await save();
    expect(statusLine()).toHaveTextContent('Skill labels saved for Student A.');
    expect(log.students[0].skills).toEqual(['Step away', 'Ask for help']);
    expect(values()).toEqual(['Step away', 'Ask for help', '', '']);
  });

  it('asks for at least one skill and leaves the skills unchanged when all fields are blank', async () => {
    const { log } = show();
    await fill(['', ' ', '', '']);
    await save();
    expect(statusLine()).toHaveTextContent('Enter at least one skill.');
    expect(log.students[0].skills).toEqual(['Use words', 'Walk away']);
  });

  it('asks for different names and leaves the skills unchanged when two skills match ignoring case', async () => {
    const { log } = show();
    await fill(['Walk away', 'walk AWAY', '', '']);
    await save();
    expect(statusLine()).toHaveTextContent('Give each skill a different name.');
    expect(log.students[0].skills).toEqual(['Use words', 'Walk away']);
  });

  it('says the labels were updated for this session when the save fails', async () => {
    const { log, store } = show();
    store.failWrites = true;
    await fill(['Step away']);
    await save();
    expect(statusLine()).toHaveTextContent('Skill labels updated for this session.');
    expect(log.students[0].skills).toEqual(['Step away']);
  });

  it('shows the latest label in the header but keeps what the teacher typed when the student updates', async () => {
    const { rerender, sam } = show();
    await fill(['Typed', '', '', '']);
    await rerender({ student: { ...sam, label: 'Renamed', skills: ['Other'] } });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Skills for Renamed' }),
    ).toBeInTheDocument();
    expect(values()).toEqual(['Typed', '', '', '']);
  });

  it('refills the fields when a different student is shown', async () => {
    const { rerender } = show();
    await fill(['Typed', '', '', '']);
    await rerender({ student: student('s2', 'Student B', ['Ask for help']) });
    expect(values()).toEqual(['Ask for help', '', '', '']);
  });
});
