import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import StaffSheetScreen from './StaffSheetScreen.svelte';
import { StudentLog } from '../domain/student-log';
import { STORAGE_KEY, createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import { createRouter } from '../navigation/router';
import { createNotices } from './notice.svelte';
import { DEFAULT_EPISODE_DESCRIPTION, type Student } from '../domain/model';
import { createNewStudent } from '../domain/student-setup';

function student(id: string, label: string, episodeDescription = 'Saved description'): Student {
  return { id, label, skills: ['Use words'], episodeDescription, episodes: [] };
}

function show(sam = student('s1', 'Student A'), store = new MemoryStore()) {
  const log = new StudentLog(createLogStorage(store));
  log.addStudent(sam);
  const notices = createNotices();
  const router = createRouter(window);
  const view = render(StaffSheetScreen, { log, router, student: sam, notices });
  return { ...view, log, notices, store, router, sam };
}

const editor = () => screen.getByLabelText('What counts as one episode?') as HTMLTextAreaElement;
const setting = () =>
  screen.getByLabelText('Setting or activity for this sheet (optional)') as HTMLInputElement;
const statusLine = () =>
  screen
    .getAllByRole('status')
    .find((el) => !/stored in this browser|could not save/.test(el.textContent ?? ''))!;
const saveButton = () => screen.getByRole('button', { name: 'Save episode description' });
const type = (el: HTMLElement, value: string) => fireEvent.input(el, { target: { value } });
const save = () => fireEvent.click(saveButton());
const printButton = () => screen.getByRole('button', { name: 'Print staff sheet' });
const toggle = () => screen.getByRole('button', { name: /^(Show|Hide) preview$/ });
const previewRegion = () => screen.getByRole('region', { name: 'Staff sheet preview' });
const sheetParagraph = (text: string) =>
  screen.getByText((_, el) => el?.tagName === 'P' && el.textContent === text);

afterEach(() => vi.restoreAllMocks());

describe('StaffSheetScreen', () => {
  it('shows the heading, a back link to the student page and the storage statement', () => {
    const { sam } = show();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Staff recording sheet for Student A' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Student A' })).toHaveAttribute(
      'href',
      `#/students/${sam.id}`,
    );
    expect(screen.getByText(/stored in this browser/)).toBeInTheDocument();
  });

  it('opens the editor showing the saved episode description, six rows tall and limited to 650 characters', () => {
    show();
    expect(editor().tagName).toBe('TEXTAREA');
    expect(editor().value).toBe('Saved description');
    expect(editor()).toHaveAttribute('rows', '6');
    expect(editor()).toHaveAttribute('maxlength', '650');
  });

  it('shows the default description for a student created in the app', () => {
    show(createNewStudent('Student N'));
    expect(editor().value).toBe(DEFAULT_EPISODE_DESCRIPTION);
  });

  it('offers an empty single-line setting field limited to 60 characters with a placeholder', () => {
    show();
    expect(setting().tagName).toBe('INPUT');
    expect(setting().value).toBe('');
    expect(setting()).toHaveAttribute('maxlength', '60');
    expect(setting()).toHaveAttribute('placeholder', 'Recess, lunch, art…');
  });

  it('has an empty status line when it opens', () => {
    show();
    expect(statusLine()).toHaveTextContent('');
  });

  it('saves the trimmed description, keeps interior line breaks, and shows what was stored', async () => {
    const { log } = show();
    await type(editor(), '  New text\nline two  ');
    await save();
    expect(statusLine()).toHaveTextContent('Episode description saved for Student A.');
    expect(log.students[0].episodeDescription).toBe('New text\nline two');
    expect(editor().value).toBe('New text\nline two');
  });

  it('saves the default description and shows it when the editor is whitespace only', async () => {
    const { log } = show();
    await type(editor(), '   ');
    await save();
    expect(log.students[0].episodeDescription).toBe(DEFAULT_EPISODE_DESCRIPTION);
    expect(editor().value).toBe(DEFAULT_EPISODE_DESCRIPTION);
  });

  it('clears any shell notice when the description is saved', async () => {
    const { notices } = show();
    notices.show('Student A added.');
    await save();
    expect(notices.current).toBeNull();
  });

  it('says the description was updated for this session when the save fails, keeping it in memory', async () => {
    const { log, store } = show();
    store.failWrites = true;
    await type(editor(), 'Session only');
    await save();
    expect(statusLine()).toHaveTextContent('Description updated for this session.');
    expect(log.students[0].episodeDescription).toBe('Session only');
  });

  it('changes nothing and shows no message when the student is no longer in the log', async () => {
    const { log, store } = show();
    const before = store.raw(STORAGE_KEY);
    log.removeStudent('s1');
    const afterDelete = store.raw(STORAGE_KEY);
    expect(afterDelete).not.toBe(before);
    await type(editor(), 'Orphan');
    await save();
    expect(statusLine()).toHaveTextContent('');
    expect(store.raw(STORAGE_KEY)).toBe(afterDelete);
  });

  it('never stores the setting or activity text and shows it empty on the next mount', async () => {
    const { log, store, unmount } = show();
    await type(setting(), 'Recess');
    await type(editor(), 'Changed');
    await save();
    expect(store.raw(STORAGE_KEY)).not.toContain('Recess');
    expect(log.students[0]).not.toHaveProperty('setting');
    unmount();
    render(StaffSheetScreen, {
      log,
      router: createRouter(window),
      student: log.students[0],
      notices: createNotices(),
    });
    expect(setting().value).toBe('');
  });

  it('does not save the description when Enter is pressed in the setting field, which sits outside the form', async () => {
    const { log } = show();
    await type(editor(), 'Unsaved edit');
    await type(setting(), 'Recess');
    await fireEvent.keyDown(setting(), { key: 'Enter' });
    expect(log.students[0].episodeDescription).toBe('Saved description');
    expect(statusLine()).toHaveTextContent('');
    expect(setting().closest('form')).toBeNull();
  });

  it('keeps what the teacher typed when the student updates in the background', async () => {
    const { rerender, sam } = show();
    await type(editor(), 'Typed');
    await rerender({ student: { ...sam, label: 'Renamed', episodeDescription: 'Other window' } });
    expect(
      screen.getByRole('heading', { level: 1, name: 'Staff recording sheet for Renamed' }),
    ).toBeInTheDocument();
    expect(editor().value).toBe('Typed');
  });

  it('refills the editor when a different student is shown', async () => {
    const { rerender } = show();
    await type(editor(), 'Typed');
    await rerender({ student: student('s2', 'Student B', 'B description') });
    expect(editor().value).toBe('B description');
  });

  it('puts the storage statement after the status line and both fields', () => {
    show();
    const storage = screen.getByText(/stored in this browser/);
    for (const el of [editor(), setting(), statusLine()]) {
      expect(el.compareDocumentPosition(storage) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('has exactly one status line of its own besides the storage statement', () => {
    show();
    const own = screen
      .getAllByRole('status')
      .filter((el) => !/stored in this browser|could not save/.test(el.textContent ?? ''));
    expect(own).toHaveLength(1);
  });

  it('updates the sheet preview as the description and setting are typed, without saving', async () => {
    const { store } = show();
    const before = store.getItem(STORAGE_KEY);
    await type(editor(), 'Typed live');
    await type(setting(), 'Recess');
    expect(sheetParagraph('Typed live')).toBeInTheDocument();
    expect(
      screen.getByText('Student A  |  Date ____________  |  Setting or activity Recess', {
        normalizer: (t) => t,
      }),
    ).toBeInTheDocument();
    expect(store.getItem(STORAGE_KEY)).toBe(before);
  });

  it('calls window.print once when Print staff sheet is clicked and leaves the status line empty', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    show();
    await fireEvent.click(printButton());
    expect(print).toHaveBeenCalledTimes(1);
    expect(statusLine()).toHaveTextContent('');
  });

  it('says printing is unavailable when window.print throws', async () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      throw new Error('no printing');
    });
    show();
    await fireEvent.click(printButton());
    expect(statusLine()).toHaveTextContent('Printing is unavailable in this browser.');
  });

  it('places Print staff sheet after the setting field and before the preview', () => {
    show();
    expect(
      setting().compareDocumentPosition(printButton()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      printButton().compareDocumentPosition(previewRegion()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('starts with the preview collapsed behind a toggle that controls the preview region, with the sheet still in the DOM', async () => {
    show();
    expect(toggle()).toHaveTextContent('Show preview');
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(toggle()).toHaveAttribute('aria-controls', previewRegion().id);
    expect(previewRegion().id).not.toBe('');
    expect(previewRegion().querySelector('[data-print-root]')).not.toBeNull();
    await fireEvent.click(toggle());
    expect(toggle()).toHaveTextContent('Hide preview');
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(previewRegion().querySelector('[data-print-root]')).not.toBeNull();
  });
});
