import { describe, it, expect, vi } from 'vitest';
import { tick } from 'svelte';
import { render, screen, fireEvent } from '@testing-library/svelte';
import AddStudentDialog from './AddStudentDialog.svelte';
import { StudentLog } from '../domain/student-log';
import { createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import { DEFAULT_EPISODE_DESCRIPTION, type Student } from '../domain/model';

const ERROR = 'Enter a different student label.';

function existing(id: string, label: string): Student {
  return { id, label, skills: ['Use words'], episodeDescription: 'd', episodes: [] };
}

async function openDialog(log: StudentLog = new StudentLog(createLogStorage(new MemoryStore()))) {
  const onadded = vi.fn();
  const view = render(AddStudentDialog, { open: false, log, onadded });
  await view.rerender({ open: true });
  await tick();
  return { ...view, log, onadded };
}

async function type(text: string) {
  await fireEvent.input(field(), { target: { value: text } });
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const field = () => screen.getByLabelText('New student label') as HTMLInputElement;

describe('AddStudentDialog', () => {
  it('is titled Add a student with a focused empty label field and the original attributes', async () => {
    await openDialog();
    expect(screen.getByRole('dialog', { name: 'Add a student' })).toBeInTheDocument();
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue('');
    expect(field()).toHaveAttribute('placeholder', 'Student A');
    expect(field()).toHaveAttribute('maxlength', '24');
    expect(field()).toHaveAttribute('autocomplete', 'off');
    expect(screen.getByRole('button', { name: 'Add student' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('adds a trimmed label with the default skills and reports it saved', async () => {
    const { log, onadded } = await openDialog();
    await type('  Student A  ');
    await click('Add student');
    expect(onadded).toHaveBeenCalledTimes(1);
    const [added, outcome] = onadded.mock.calls[0];
    expect(outcome).toBe('saved');
    expect(added).toMatchObject({
      label: 'Student A',
      skills: ['Use words', 'Take deep breaths', 'Walk away', 'Ask for help'],
      episodeDescription: DEFAULT_EPISODE_DESCRIPTION,
      episodes: [],
    });
    expect(log.students).toEqual([added]);
  });

  it('submits the label through a form whose submit button is Add student', async () => {
    const { onadded } = await openDialog();
    expect(screen.getByRole('button', { name: 'Add student' })).toHaveAttribute('type', 'submit');
    expect((screen.getByRole('button', { name: 'Add student' }) as HTMLButtonElement).form).toBe(
      field().form,
    );
    await type('Student A');
    await fireEvent.submit(field().form!);
    expect(onadded).toHaveBeenCalledTimes(1);
  });

  it('closes the dialog before reporting the added student', async () => {
    const onadded = vi.fn(() => expect(screen.queryByRole('dialog')).toBeNull());
    const view = render(AddStudentDialog, {
      open: false,
      log: new StudentLog(createLogStorage(new MemoryStore())),
      onadded,
    });
    await view.rerender({ open: true });
    await tick();
    await type('Student A');
    await fireEvent.submit(field().form!);
    expect(onadded).toHaveBeenCalledTimes(1);
  });

  it('reports kept-for-session when the log cannot save', async () => {
    const store = new MemoryStore();
    store.failWrites = true;
    const { onadded } = await openDialog(new StudentLog(createLogStorage(store)));
    await type('Student A');
    await fireEvent.submit(field().form!);
    expect(onadded.mock.calls[0][1]).toBe('kept-for-session');
  });

  it.each([
    ['an empty label', ''],
    ['a blank label', '   '],
    ['a case-insensitive duplicate', 'student a'],
  ])('shows the field error and adds nothing for %s', async (_name, text) => {
    const log = new StudentLog(createLogStorage(new MemoryStore()));
    log.addStudent(existing('s1', 'Student A'));
    const { onadded } = await openDialog(log);
    if (text) await type(text);
    await click('Add student');
    expect(screen.getByText(ERROR)).toBeInTheDocument();
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    expect(onadded).not.toHaveBeenCalled();
    expect(log.students).toHaveLength(1);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows the same error when the log itself refuses the label', async () => {
    const log = {
      students: [],
      addStudent: vi.fn(() => ({ outcome: 'refused', reason: 'label-in-use' })),
    } as unknown as StudentLog;
    const { onadded } = await openDialog(log);
    await type('Student A');
    await fireEvent.submit(field().form!);
    expect(log.addStudent).toHaveBeenCalledTimes(1);
    expect(screen.getByText(ERROR)).toBeInTheDocument();
    expect(onadded).not.toHaveBeenCalled();
  });

  it('closes without adding when Cancel is chosen', async () => {
    const { log, onadded } = await openDialog();
    await type('Student A');
    await click('Cancel');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onadded).not.toHaveBeenCalled();
    expect(log.students).toEqual([]);
  });

  it('closes without adding when Escape is pressed', async () => {
    const { log, onadded } = await openDialog();
    await fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onadded).not.toHaveBeenCalled();
    expect(log.students).toEqual([]);
  });

  it('opens with an empty field and no error after an earlier refused attempt', async () => {
    const view = await openDialog();
    await click('Add student');
    expect(screen.getByText(ERROR)).toBeInTheDocument();
    await click('Cancel');
    await view.rerender({ open: true });
    await tick();
    expect(field()).toHaveValue('');
    expect(screen.queryByText(ERROR)).toBeNull();
    expect(field()).toHaveFocus();
  });
});
