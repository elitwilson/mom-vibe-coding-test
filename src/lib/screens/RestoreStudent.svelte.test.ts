import { describe, it, expect, vi } from 'vitest';
import { tick } from 'svelte';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';
import RestoreStudent from './RestoreStudent.svelte';
import { StudentLog } from '../domain/student-log';
import { createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import { exportStudentCsv } from '../domain/csv';
import type { Episode, Student } from '../domain/model';

function episode(id: string): Episode {
  return {
    id,
    setting: 'recess',
    justBefore: 'U',
    hit: true,
    skill: '',
    localDateTime: `2026-11-2${id}T10:15`,
  };
}
function student(id: string, label: string, episodes: Episode[] = []): Student {
  return { id, label, skills: ['Use words'], episodeDescription: 'd', episodes };
}

function setup(stored: Student[] = [], store = new MemoryStore()) {
  const log = new StudentLog(createLogStorage(store));
  for (const s of stored) log.addStudent(s);
  const onresult = vi.fn();
  const view = render(RestoreStudent, { log, onresult });
  return { ...view, log, store, onresult };
}

async function choose(container: HTMLElement, text: string) {
  const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
  const file = new File([text], 'x.csv', { type: 'text/csv' });
  await fireEvent.change(input, { target: { files: [file] } });
  await tick();
}

const dialogNamed = (name: string) => screen.findByRole('dialog', { name });

describe('restoring from a downloaded file', () => {
  it('offers a Restore from a downloaded file button and a hidden file input limited to csv', () => {
    const { container } = setup();
    expect(screen.getByRole('button', { name: 'Restore from a downloaded file' })).toBeVisible();
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    expect(input.accept).toContain('.csv');
    expect(input).toHaveAttribute('aria-hidden', 'true');
  });

  it('opens the file picker when the Restore button is pressed', async () => {
    const { container } = setup();
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    const click = vi.spyOn(input, 'click').mockImplementation(() => {});
    await fireEvent.click(screen.getByRole('button', { name: 'Restore from a downloaded file' }));
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the picker is cancelled with no file chosen', async () => {
    const { container, onresult, log } = setup();
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await fireEvent.change(input, { target: { files: [] } });
    await tick();
    expect(onresult).not.toHaveBeenCalled();
    expect(log.students).toEqual([]);
  });

  it('reports the plain-language error and changes nothing for a file that is not a log', async () => {
    const { container, onresult, log } = setup([student('a', 'Amy')]);
    await choose(container, 'hello,world');
    await waitFor(() =>
      expect(onresult).toHaveBeenCalledWith('Choose a log downloaded from Safe Hands Log.'),
    );
    expect(log.students.map((s) => s.id)).toEqual(['a']);
  });

  it('reports which row to check for a log with a bad row and changes nothing', async () => {
    const { container, onresult, log } = setup();
    await choose(
      container,
      exportStudentCsv(student('x', 'Xi', [episode('1')])).replace('Yes', 'Maybe'),
    );
    await waitFor(() => expect(onresult).toHaveBeenCalledTimes(1));
    expect(onresult.mock.calls[0][0]).toMatch(/^Check row \d+ of the downloaded log\.$/);
    expect(log.students).toEqual([]);
  });

  it('adds a student the device does not know straight away with no dialog', async () => {
    const { container, onresult, log } = setup([student('a', 'Amy')]);
    const incoming = student('x', 'Xi', [episode('1'), episode('2')]);
    await choose(container, exportStudentCsv(incoming));
    await waitFor(() => expect(onresult).toHaveBeenCalledWith('Xi added.'));
    expect(log.students.find((s) => s.id === 'x')).toEqual(incoming);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says the student was added for this session when the device cannot save', async () => {
    const { container, onresult, store } = setup();
    store.failWrites = true;
    await choose(container, exportStudentCsv(student('x', 'Xi')));
    await waitFor(() => expect(onresult).toHaveBeenCalledWith('Xi added for this session.'));
  });

  it('asks before replacing a student already on this device, focusing Cancel', async () => {
    const { container } = setup([student('a', 'Amy')]);
    await choose(container, exportStudentCsv(student('a', 'Amy', [episode('1')])));
    const dialog = await dialogNamed('Replace Amy?');
    expect(dialog).toHaveTextContent(
      "The downloaded file is a log for Amy. Restoring it replaces Amy's skills and entries on this device with the ones in the file. This cannot be undone.",
    );
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(within(dialog).getByRole('button', { name: 'Replace Amy' })).toBeInTheDocument();
  });

  it('leaves the student alone and says nothing when the replace is cancelled', async () => {
    const { container, onresult, log } = setup([student('a', 'Amy')]);
    await choose(container, exportStudentCsv(student('a', 'Amy', [episode('1')])));
    const dialog = await dialogNamed('Replace Amy?');
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await tick();
    expect(log.students[0].episodes).toHaveLength(0);
    expect(onresult).not.toHaveBeenCalled();
  });

  it('replaces the student with the file contents and reports it when confirmed', async () => {
    const { container, onresult, log } = setup([student('a', 'Amy')]);
    await choose(container, exportStudentCsv(student('a', 'Amy', [episode('1'), episode('2')])));
    const dialog = await dialogNamed('Replace Amy?');
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Replace Amy' }));
    await waitFor(() =>
      expect(onresult).toHaveBeenCalledWith('Amy restored from the downloaded file.'),
    );
    expect(log.students[0].episodes).toHaveLength(2);
    expect(onresult).toHaveBeenCalledTimes(1);
  });

  it('keeps the stored student and says so when the replace cannot be saved', async () => {
    const { container, onresult, log, store } = setup([student('a', 'Amy')]);
    store.failWrites = true;
    await choose(container, exportStudentCsv(student('a', 'Amy', [episode('1')])));
    const dialog = await dialogNamed('Replace Amy?');
    await fireEvent.click(within(dialog).getByRole('button', { name: 'Replace Amy' }));
    await waitFor(() =>
      expect(onresult).toHaveBeenCalledWith(
        'This browser could not save the change. Amy was not changed.',
      ),
    );
    expect(log.students[0].episodes).toHaveLength(0);
  });

  describe('when the downloaded label belongs to another student', () => {
    const clashing = () => exportStudentCsv(student('x', 'amy', [episode('1'), episode('2')]));

    it('asks for a different label in a dialog focused on the label field', async () => {
      const { container } = setup([student('a', 'Amy')]);
      await choose(container, clashing());
      const dialog = await dialogNamed('Choose a different label');
      expect(dialog).toHaveTextContent(
        'The downloaded log is for amy, but Amy is already a student on this device. Enter a different label to restore it under.',
      );
      const field = within(dialog).getByLabelText('New student label');
      expect(field).toHaveFocus();
      expect(field).toHaveAttribute('maxlength', '24');
    });

    it.each([
      ['empty', ''],
      ['a label already in use ignoring case', 'AMY'],
    ])('refuses %s with an error on the field and changes nothing', async (_name, typed) => {
      const { container, onresult, log } = setup([student('a', 'Amy')]);
      await choose(container, clashing());
      const dialog = await dialogNamed('Choose a different label');
      const field = within(dialog).getByLabelText('New student label') as HTMLInputElement;
      await fireEvent.input(field, { target: { value: typed } });
      await fireEvent.submit(field.form!);
      await tick();
      expect(field).toHaveAttribute('aria-invalid', 'true');
      expect(dialog).toHaveTextContent('Enter a different student label.');
      expect(log.students).toHaveLength(1);
      expect(onresult).not.toHaveBeenCalled();
    });

    it('adds the student under the typed label with all their entries', async () => {
      const { container, onresult, log } = setup([student('a', 'Amy')]);
      await choose(container, clashing());
      const dialog = await dialogNamed('Choose a different label');
      const field = within(dialog).getByLabelText('New student label') as HTMLInputElement;
      await fireEvent.input(field, { target: { value: 'Robin' } });
      await fireEvent.submit(field.form!);
      await waitFor(() => expect(onresult).toHaveBeenCalledWith('Robin added.'));
      const added = log.students.find((s) => s.id === 'x')!;
      expect(added.label).toBe('Robin');
      expect(added.episodes).toHaveLength(2);
    });

    it('changes nothing and says nothing when cancelled', async () => {
      const { container, onresult, log } = setup([student('a', 'Amy')]);
      await choose(container, clashing());
      const dialog = await dialogNamed('Choose a different label');
      await fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
      await tick();
      expect(log.students).toHaveLength(1);
      expect(onresult).not.toHaveBeenCalled();
    });

    it('accepts the id-matched student own label and routes it to the replace confirmation', async () => {
      const { container } = setup([student('a', 'Amy'), student('b', 'Bo')]);
      await choose(container, exportStudentCsv(student('b', 'amy', [episode('1')])));
      const label = await dialogNamed('Choose a different label');
      const field = within(label).getByLabelText('New student label') as HTMLInputElement;
      await fireEvent.input(field, { target: { value: 'Bo' } });
      await fireEvent.submit(field.form!);
      expect(await dialogNamed('Replace Bo?')).toBeInTheDocument();
    });

    it('asks to confirm the replace when the file id also matches another stored student', async () => {
      const { container, onresult, log } = setup([student('a', 'Amy'), student('b', 'Bo')]);
      await choose(container, exportStudentCsv(student('b', 'amy', [episode('1'), episode('2')])));
      const label = await dialogNamed('Choose a different label');
      const field = within(label).getByLabelText('New student label') as HTMLInputElement;
      await fireEvent.input(field, { target: { value: 'Robin' } });
      await fireEvent.submit(field.form!);
      const replace = await dialogNamed('Replace Bo?');
      expect(log.students.find((s) => s.id === 'b')!.episodes).toHaveLength(0);
      await fireEvent.click(within(replace).getByRole('button', { name: 'Cancel' }));
      await tick();
      expect(log.students.find((s) => s.id === 'b')).toMatchObject({ label: 'Bo', episodes: [] });
      expect(onresult).not.toHaveBeenCalled();

      await choose(container, exportStudentCsv(student('b', 'amy', [episode('1'), episode('2')])));
      const again = await dialogNamed('Choose a different label');
      const field2 = within(again).getByLabelText('New student label') as HTMLInputElement;
      await fireEvent.input(field2, { target: { value: 'Robin' } });
      await fireEvent.submit(field2.form!);
      const confirm = await dialogNamed('Replace Bo?');
      await fireEvent.click(within(confirm).getByRole('button', { name: 'Replace Bo' }));
      await waitFor(() => expect(onresult).toHaveBeenCalledTimes(1));
      expect(log.students.find((s) => s.id === 'b')).toMatchObject({ label: 'Robin' });
      expect(log.students.find((s) => s.id === 'b')!.episodes).toHaveLength(2);
    });
  });

  it('runs the flow again when the same file is chosen a second time', async () => {
    const { container, onresult } = setup();
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    await choose(container, 'hello,world');
    await choose(container, 'hello,world');
    await waitFor(() => expect(onresult).toHaveBeenCalledTimes(2));
    expect(input.value).toBe('');
  });
});
