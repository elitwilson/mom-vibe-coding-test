import { afterEach, describe, it, expect, vi } from 'vitest';
import { tick } from 'svelte';
import { setViewportWide } from '../components/testing/match-media';
import { cleanup, render, screen, fireEvent, within } from '@testing-library/svelte';
import RecordScreen from './RecordScreen.svelte';
import { StudentLog } from '../domain/student-log';
import { createLogStorage } from '../domain/storage';
import { MemoryStore } from '../domain/testing/memory-store';
import { createRouter, type Router } from '../navigation/router';
import { createNotices } from './notice.svelte';
import { episodeResultMessage, episodeSummary, outcomeText } from '../domain/episode-text';
import { formatLocalDateTime } from '../domain/student-summary';
import {
  JUST_BEFORE_CODES,
  JUST_BEFORE_LABELS,
  SETTING_CODES,
  SETTING_LABELS,
  type Episode,
  type Student,
} from '../domain/model';

const UNSET = 'Time fills in on your first tap';
const NOW = new Date(2026, 2, 5, 9, 7);
const STAMPED = formatLocalDateTime('2026-03-05T09:07');

const sam: Student = {
  id: 's1',
  label: 'Sam',
  skills: ['Use words', 'Ask for a break'],
  episodeDescription: 'd',
  episodes: [],
};

function show(store = new MemoryStore()) {
  const log = new StudentLog(createLogStorage(store));
  log.addStudent(sam);
  const router = createRouter(window);
  const notices = createNotices();
  const view = render(RecordScreen, {
    log,
    router,
    notices,
    student: log.students[0],
    now: () => NOW,
  });
  return { ...view, log, store };
}

const click = (role: 'radio' | 'checkbox' | 'button', name: string) =>
  fireEvent.click(screen.getByRole(role, { name }));
const save = () => screen.getByRole('button', { name: 'Save episode' });
const resultLine = () => screen.getAllByRole('status')[0];
const follows = (a: Element, b: Element) =>
  !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

async function fillComplete() {
  await click('radio', 'Recess');
  await click('radio', 'Unknown');
  await click('checkbox', 'Hit');
}

describe('RecordScreen', () => {
  it('titles the page for the student and links back to their page', () => {
    show();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Record an episode for Sam' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Sam' })).toHaveAttribute(
      'href',
      '#/students/s1',
    );
  });

  it('asks the three questions with the original choices in order', () => {
    show();
    const setting = screen.getByRole('group', { name: 'What was happening?' });
    expect(
      within(setting)
        .getAllByRole('radio')
        .map((r) => (r as HTMLInputElement).labels?.[0].textContent?.trim()),
    ).toEqual(SETTING_CODES.map((c) => SETTING_LABELS[c]));
    const before = screen.getByRole('group', { name: 'What happened just before?' });
    expect(
      within(before)
        .getAllByRole('radio')
        .map((r) => (r as HTMLInputElement).labels?.[0].textContent?.trim()),
    ).toEqual(JUST_BEFORE_CODES.map((c) => JUST_BEFORE_LABELS[c]));
    const outcome = screen.getByRole('group', { name: 'What did the student do?' });
    expect(within(outcome).getByRole('checkbox', { name: 'Hit' })).toBeInTheDocument();
    expect(within(outcome).getByRole('button', { name: 'Used a skill' })).toBeInTheDocument();
  });

  it('shows all three questions at once on a computer, in one grid of columns', () => {
    show();
    const groups = [
      'What was happening?',
      'What happened just before?',
      'What did the student do?',
    ].map((n) => screen.getByRole('group', { name: n }));
    const grid = groups[0].parentElement!;
    expect(grid.classList).toContain('md:grid-cols-3');
    expect(groups.every((g) => g.closest('.md\\:grid-cols-3') === grid)).toBe(true);
  });

  it('starts with the time unset and no Change time button', () => {
    show();
    expect(screen.getByText(UNSET)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Change time' })).toBeNull();
  });

  it('leaves the time unset when Hit or a skill is chosen first', async () => {
    show();
    await click('checkbox', 'Hit');
    await click('button', 'Used a skill');
    await click('button', 'Use words');
    expect(screen.getByText(UNSET)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Change time' })).toBeNull();
  });

  it('stamps the time on the first setting choice', async () => {
    show();
    await click('radio', 'Recess');
    expect(screen.getByText(STAMPED)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Change time' })).toBeInTheDocument();
  });

  it('stamps the time on the first just-before choice', async () => {
    show();
    await click('radio', 'Unknown');
    expect(screen.getByText(STAMPED)).toBeInTheDocument();
  });

  it('lets the teacher edit the time and keeps it through later choices', async () => {
    show();
    await click('radio', 'Recess');
    await click('button', 'Change time');
    const field = screen.getByLabelText('Episode date and time') as HTMLInputElement;
    expect(field.value).toBe('2026-03-05T09:07');
    await fireEvent.input(field, { target: { value: '2026-03-01T14:30' } });
    expect(screen.getByText(formatLocalDateTime('2026-03-01T14:30'))).toBeInTheDocument();
    await click('radio', 'Unknown');
    expect(screen.getByText(formatLocalDateTime('2026-03-01T14:30'))).toBeInTheDocument();
    await click('button', 'Done');
    expect(screen.queryByLabelText('Episode date and time')).toBeNull();
  });

  it('reads as unset and disables Save when the time field is emptied, and later choices do not re-stamp', async () => {
    show();
    await fillComplete();
    expect(save()).toBeEnabled();
    await click('button', 'Change time');
    await fireEvent.input(screen.getByLabelText('Episode date and time'), {
      target: { value: '' },
    });
    expect(screen.getByText(UNSET)).toBeInTheDocument();
    expect(save()).toBeDisabled();
    await click('radio', 'Lunch');
    expect(screen.getByText(UNSET)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done' })).toBeInTheDocument();
  });

  it('enables Save only when a setting, a just-before answer and Hit or a skill are chosen', async () => {
    show();
    expect(save()).toBeDisabled();
    await click('radio', 'Recess');
    await click('checkbox', 'Hit');
    expect(save()).toBeDisabled();
    await click('radio', 'Unknown');
    expect(save()).toBeEnabled();
    await click('checkbox', 'Hit');
    expect(save()).toBeDisabled();
    await click('button', 'Used a skill');
    await click('button', 'Use words');
    expect(save()).toBeEnabled();
  });

  it('shows a chosen skill on the button and clears it with Clear skill', async () => {
    show();
    await click('button', 'Used a skill');
    expect(screen.queryByRole('button', { name: 'Clear skill' })).toBeNull();
    await click('button', 'Use words');
    const chosen = screen.getByRole('button', { name: 'Use words' });
    expect(chosen).toHaveAttribute('aria-pressed', 'true');
    await fireEvent.click(chosen);
    await click('button', 'Clear skill');
    const reset = screen.getByRole('button', { name: 'Used a skill' });
    expect(reset).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps the skill when the skill dialog is cancelled', async () => {
    show();
    await click('button', 'Used a skill');
    await click('button', 'Use words');
    await click('button', 'Use words');
    await click('button', 'Cancel');
    expect(screen.getByRole('button', { name: 'Use words' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('saves a complete draft as one episode and reports it with a link back to the student', async () => {
    const { log } = show();
    await click('radio', 'Recess');
    await click('radio', 'Unknown');
    await click('button', 'Used a skill');
    await click('button', 'Use words');
    await click('checkbox', 'Hit');
    await click('button', 'Save episode');
    const episodes = log.students[0].episodes;
    expect(episodes).toHaveLength(1);
    expect(episodes[0]).toMatchObject({
      setting: 'recess',
      justBefore: 'U',
      hit: true,
      skill: 'Use words',
      localDateTime: '2026-03-05T09:07',
    });
    expect(resultLine()).toHaveTextContent(
      episodeResultMessage('new', 'saved', 'Sam', episodes[0]),
    );
    expect(resultLine().textContent).toMatch(/^Saved for Sam · /);
    expect(screen.getByRole('link', { name: 'Done recording' })).toHaveAttribute(
      'href',
      '#/students/s1',
    );
  });

  it('returns the form to its starting state after saving', async () => {
    show();
    await fillComplete();
    await click('button', 'Change time');
    await click('button', 'Save episode');
    for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Hit' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Used a skill' })).toBeInTheDocument();
    expect(screen.getByText(UNSET)).toBeInTheDocument();
    expect(screen.queryByLabelText('Episode date and time')).toBeNull();
    expect(save()).toBeDisabled();
    expect(screen.getByRole('group', { name: 'What was happening?' })).toHaveFocus();
  });

  it('keeps the episode in memory and says so when the browser cannot save', async () => {
    const store = new MemoryStore();
    const { log } = show(store);
    store.failWrites = true;
    await fillComplete();
    await click('button', 'Save episode');
    const episodes = log.students[0].episodes;
    expect(episodes).toHaveLength(1);
    expect(resultLine()).toHaveTextContent(
      episodeResultMessage('new', 'kept-for-session', 'Sam', episodes[0]),
    );
    expect(resultLine().textContent).toMatch(
      /^Added for this session\. Download the log before closing\. · /,
    );
    expect(screen.getByRole('link', { name: 'Done recording' })).toBeInTheDocument();
  });

  it('clears the result and the Done recording link when the next episode is first stamped', async () => {
    show();
    await fillComplete();
    await click('button', 'Save episode');
    expect(screen.getByRole('link', { name: 'Done recording' })).toBeInTheDocument();
    await click('checkbox', 'Hit');
    expect(resultLine().textContent).not.toBe('');
    await click('radio', 'Lunch');
    expect(resultLine().textContent).toBe('');
    expect(screen.queryByRole('link', { name: 'Done recording' })).toBeNull();
  });

  it('shows no Done recording link before anything is saved', () => {
    show();
    expect(screen.queryByRole('link', { name: 'Done recording' })).toBeNull();
  });

  it('resets every answer, the time, the open time field and the result with Clear episode, without confirmation', async () => {
    show();
    await fillComplete();
    await click('button', 'Save episode');
    await fillComplete();
    await click('button', 'Used a skill');
    await click('button', 'Use words');
    await click('button', 'Change time');
    await click('button', 'Clear episode');
    for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Hit' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Used a skill' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByText(UNSET)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Change time' })).toBeNull();
    expect(screen.queryByLabelText('Episode date and time')).toBeNull();
    expect(resultLine().textContent).toBe('');
    expect(screen.queryByRole('link', { name: 'Done recording' })).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('leaves the draft as it was and shows no message when the save is refused', async () => {
    const { log } = show();
    await fillComplete();
    log.removeStudent('s1');
    await click('button', 'Save episode');
    expect(resultLine().textContent).toBe('');
    expect(screen.getByRole('radio', { name: 'Recess' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Hit' })).toBeChecked();
    expect(save()).toBeEnabled();
  });

  it('puts the storage statement after the form', () => {
    show();
    const storage = screen.getByText(/stored in this browser/);
    expect(follows(save().closest('form')!, storage)).toBe(true);
  });

  it('keeps the result line above the form', () => {
    show();
    expect(follows(resultLine(), save().closest('form')!)).toBe(true);
  });
});

describe('RecordScreen on a phone', () => {
  const SETTING = 'What was happening?';
  const BEFORE = 'What happened just before?';
  const OUTCOME = 'What did the student do?';
  const group = (name: string) => screen.queryByRole('group', { name });
  const phone = () => {
    setViewportWide(false);
    return show();
  };
  const current = () =>
    screen.getAllByRole('listitem').find((i) => i.getAttribute('aria-current') === 'step');

  it('shows only the setting question at first and no result link', () => {
    phone();
    expect(group(SETTING)).toBeInTheDocument();
    expect(group(BEFORE)).toBeNull();
    expect(group(OUTCOME)).toBeNull();
    expect(current()).toHaveTextContent('Setting');
  });

  it('does not move focus on first render', () => {
    phone();
    expect(group(SETTING)).not.toHaveFocus();
  });

  it('moves to just-before after a setting is chosen, then to the outcome step', async () => {
    phone();
    await click('radio', 'Recess');
    expect(group(SETTING)).toBeNull();
    expect(group(BEFORE)).toBeInTheDocument();
    expect(group(BEFORE)).toHaveFocus();
    await click('radio', 'Unknown');
    expect(group(BEFORE)).toBeNull();
    expect(group(OUTCOME)).toHaveFocus();
  });

  it('holds Hit, Used a skill, the time line, Save and Clear on the outcome step only', async () => {
    phone();
    await click('radio', 'Recess');
    expect(screen.queryByRole('button', { name: 'Save episode' })).toBeNull();
    expect(screen.queryByText(STAMPED)).toBeNull();
    await click('radio', 'Unknown');
    expect(screen.getByRole('checkbox', { name: 'Hit' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Used a skill' })).toBeInTheDocument();
    expect(screen.getByText(STAMPED)).toBeInTheDocument();
    expect(save()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear episode' })).toBeInTheDocument();
  });

  it('stays on the outcome step when Hit or a skill is chosen', async () => {
    phone();
    await click('radio', 'Recess');
    await click('radio', 'Unknown');
    await click('checkbox', 'Hit');
    await click('button', 'Used a skill');
    await click('button', 'Use words');
    expect(group(OUTCOME)).toBeInTheDocument();
    expect(current()).toHaveTextContent('Outcome');
  });

  it('marks the current step and shows the answers chosen so far', async () => {
    phone();
    await click('radio', 'Recess');
    expect(current()).toHaveTextContent('Just before');
    expect(screen.getByText('Recess')).toBeInTheDocument();
    await click('radio', 'Unknown');
    expect(current()).toHaveTextContent('Outcome');
    expect(screen.getByText('Unknown')).toBeInTheDocument();
  });

  it('returns to an earlier step from the indicator with its answer still selected', async () => {
    phone();
    await click('radio', 'Recess');
    await click('radio', 'Unknown');
    await fireEvent.click(screen.getByRole('button', { name: /^Setting/ }));
    expect(group(OUTCOME)).toBeNull();
    expect(screen.getByRole('radio', { name: 'Recess' })).toBeChecked();
    expect(group(SETTING)).toHaveFocus();
  });

  it('moves on when the already selected choice is tapped on a revisited step', async () => {
    phone();
    await click('radio', 'Recess');
    await click('radio', 'Unknown');
    await fireEvent.click(screen.getByRole('button', { name: /^Setting/ }));
    await click('radio', 'Recess');
    expect(group(BEFORE)).toBeInTheDocument();
  });

  it('keeps the step on an arrow-key selection but stamps the time', async () => {
    phone();
    await fireEvent.keyDown(screen.getByRole('radio', { name: 'Arrival' }), { key: 'ArrowRight' });
    await click('radio', 'Whole-group instruction');
    expect(group(SETTING)).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Whole-group instruction' })).toBeChecked();
    await fireEvent.keyDown(screen.getByRole('radio', { name: 'Whole-group instruction' }), {
      key: 'Enter',
    });
    expect(group(BEFORE)).toBeInTheDocument();
    await click('radio', 'Unknown');
    expect(screen.getByText(STAMPED)).toBeInTheDocument();
  });

  it('does not submit the form when Enter advances from a revisited step', async () => {
    const { log } = phone();
    await click('radio', 'Recess');
    await click('radio', 'Unknown');
    await click('checkbox', 'Hit');
    await fireEvent.click(screen.getByRole('button', { name: /^Setting/ }));
    await fireEvent.keyDown(screen.getByRole('radio', { name: 'Recess' }), { key: 'Enter' });
    expect(log.students[0].episodes).toHaveLength(0);
    expect(group(BEFORE)).toBeInTheDocument();
  });

  it('returns to the first question after saving, with the result showing', async () => {
    phone();
    await click('radio', 'Recess');
    await click('radio', 'Unknown');
    await click('checkbox', 'Hit');
    await click('button', 'Save episode');
    expect(group(SETTING)).toBeInTheDocument();
    expect(group(SETTING)).toHaveFocus();
    expect(resultLine().textContent).toMatch(/^Saved for Sam · /);
    expect(screen.getByRole('link', { name: 'Done recording' })).toBeInTheDocument();
  });

  it('returns to the first question when the episode is cleared', async () => {
    phone();
    await click('radio', 'Recess');
    await click('radio', 'Unknown');
    await click('button', 'Clear episode');
    expect(group(SETTING)).toBeInTheDocument();
    expect(group(OUTCOME)).toBeNull();
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
  });

  it('shows all three questions and no step indicator on a computer', async () => {
    show();
    await click('radio', 'Recess');
    expect(group(SETTING)).toBeInTheDocument();
    expect(group(BEFORE)).toBeInTheDocument();
    expect(group(OUTCOME)).toBeInTheDocument();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});

describe('RecordScreen editing a saved episode', () => {
  const saved: Episode = {
    id: 'e1',
    setting: 'recess',
    justBefore: 'P',
    hit: true,
    skill: 'Use words',
    localDateTime: '2026-03-01T14:30',
  };
  const other: Episode = {
    ...saved,
    id: 'e2',
    setting: 'lunch',
    localDateTime: '2026-03-02T12:00',
  };

  function edit(over: Partial<Episode> = {}, studentSkills = sam.skills) {
    const store = new MemoryStore();
    const log = new StudentLog(createLogStorage(store));
    const episode = { ...saved, ...over };
    log.addStudent({ ...sam, skills: studentSkills, episodes: [other, episode] });
    const router = createRouter(window);
    const replace = vi.spyOn(router, 'replace').mockImplementation(() => {});
    const notices = createNotices();
    const view = render(RecordScreen, {
      log,
      router,
      notices,
      student: log.students[0],
      episode,
      now: () => NOW,
    });
    return { ...view, log, store, replace, notices, episode };
  }
  const saveChanges = () => screen.getByRole('button', { name: 'Save changes' });
  const studentRoute = { name: 'student', studentId: 's1' };

  it('titles the page as an edit for the student and links back to their page', () => {
    edit();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Edit episode for Sam' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Sam' })).toHaveAttribute(
      'href',
      '#/students/s1',
    );
  });

  it('opens filled with the saved answers, skill and time, with the time field showing', async () => {
    edit();
    expect(screen.getByRole('radio', { name: 'Recess' })).toBeChecked();
    expect(screen.getByRole('radio', { name: JUST_BEFORE_LABELS.P })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Hit' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Use words' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText(formatLocalDateTime('2026-03-01T14:30'))).toBeInTheDocument();
    expect((screen.getByLabelText('Episode date and time') as HTMLInputElement).value).toBe(
      '2026-03-01T14:30',
    );
    expect(screen.getByRole('button', { name: 'Done' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.queryByRole('button', { name: 'Change time' })).toBeNull();
    await click('button', 'Done');
    expect(screen.queryByLabelText('Episode date and time')).toBeNull();
  });

  it('opens an edit with the date and time field showing, without focusing it', () => {
    edit();
    expect(screen.getByLabelText('Episode date and time')).not.toHaveFocus();
  });

  it('offers Save changes and Cancel edit in place of the new-episode buttons', () => {
    edit();
    expect(saveChanges()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel edit' })).toBeInTheDocument();
    for (const name of ['Save episode', 'Clear episode']) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
    expect(screen.queryByRole('link', { name: 'Done recording' })).toBeNull();
  });

  it('enables Save changes on open and disables it when the time is emptied', async () => {
    edit();
    expect(saveChanges()).toBeEnabled();
    await fireEvent.input(screen.getByLabelText('Episode date and time'), {
      target: { value: '' },
    });
    expect(saveChanges()).toBeDisabled();
  });

  it('writes nothing and returns to the student page on Cancel edit', async () => {
    const { log, replace } = edit();
    const before = JSON.stringify(log.students);
    await fireEvent.click(screen.getByRole('button', { name: 'Cancel edit' }));
    expect(JSON.stringify(log.students)).toBe(before);
    expect(replace).toHaveBeenCalledWith(studentRoute);
  });

  it('replaces the episode in place keeping its id, shows the notice and returns to the student page', async () => {
    const { log, replace, notices } = edit();
    await click('checkbox', 'Hit');
    await click('radio', 'Lunch');
    await fireEvent.click(saveChanges());
    const episodes = log.students[0].episodes;
    expect(episodes).toHaveLength(2);
    expect(episodes[1]).toEqual({ ...saved, setting: 'lunch', hit: false });
    expect(notices.current).toBe(
      `Changes saved for Sam · ${episodeSummary({ ...saved, setting: 'lunch', hit: false })}`,
    );
    expect(replace).toHaveBeenCalledWith(studentRoute);
  });

  it('keeps the change in memory and says so when the browser cannot save', async () => {
    const { log, store, notices, replace } = edit();
    store.failWrites = true;
    await click('checkbox', 'Hit');
    await fireEvent.click(saveChanges());
    const updated = log.students[0].episodes[1];
    expect(updated.hit).toBe(false);
    expect(notices.current).toBe(
      `Changes kept for this session. Download the log before closing. · ${episodeSummary(updated)}`,
    );
    expect(replace).toHaveBeenCalledWith(studentRoute);
  });

  it('says the episode is gone, writes nothing and keeps the draft when it was deleted meanwhile', async () => {
    const { log, replace, notices } = edit();
    log.deleteEpisode('s1', 'e1');
    const before = JSON.stringify(log.students);
    await click('radio', 'Lunch');
    await fireEvent.click(saveChanges());
    expect(resultLine()).toHaveTextContent('That episode is no longer in this log.');
    expect(JSON.stringify(log.students)).toBe(before);
    expect(notices.current).toBeNull();
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByRole('radio', { name: 'Lunch' })).toBeChecked();
  });

  it('shows no message and stays put when the student is gone', async () => {
    const { log, replace, notices } = edit();
    log.removeStudent('s1');
    await fireEvent.click(saveChanges());
    expect(resultLine()).toHaveTextContent('');
    expect(notices.current).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it('offers Delete episode when editing but never when recording a new episode', async () => {
    edit();
    expect(screen.getByRole('button', { name: 'Delete episode' })).toBeInTheDocument();
    cleanup();
    show();
    expect(screen.queryByRole('button', { name: 'Delete episode' })).toBeNull();
  });

  it('deletes after confirmation, shows the deleted notice and returns to the student page', async () => {
    const { log, replace, notices } = edit();
    await click('button', 'Delete episode');
    await fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Delete this episode?' })).getByRole('button', {
        name: 'Delete episode',
      }),
    );
    expect(log.students[0].episodes.map((e) => e.id)).toEqual(['e2']);
    expect(notices.current).toBe('Episode deleted.');
    expect(replace).toHaveBeenCalledWith(studentRoute);
  });

  it('says the episode is gone on the screen when confirming a delete of one already deleted', async () => {
    const { log, replace, notices } = edit();
    await click('button', 'Delete episode');
    log.deleteEpisode('s1', 'e1');
    await fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete episode' }),
    );
    await tick();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(resultLine()).toHaveTextContent('That episode is no longer in this log.');
    expect(notices.current).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  describe('with a recorded skill that is no longer on the student list', () => {
    const gone = { skill: 'Ask for a break' };
    const skills = ['Use words', 'Walk away'];
    const dialogChoices = () =>
      within(screen.getByRole('dialog'))
        .getAllByRole('button')
        .map((b) => b.textContent?.trim())
        .filter((t) => t !== 'Cancel' && t !== 'Clear skill' && t !== 'Close');

    it('shows it pressed on the button and last in the dialog, selected', async () => {
      edit(gone, skills);
      const button = screen.getByRole('button', { name: 'Ask for a break' });
      expect(button).toHaveAttribute('aria-pressed', 'true');
      await fireEvent.click(button);
      expect(dialogChoices()).toEqual(['Use words', 'Walk away', 'Ask for a break']);
      expect(
        within(screen.getByRole('dialog')).getByRole('button', { name: 'Ask for a break' }),
      ).toHaveAttribute('aria-pressed', 'true');
    });

    it('stays listed after another skill is chosen so it can be picked back', async () => {
      edit(gone, skills);
      await click('button', 'Ask for a break');
      await fireEvent.click(
        within(screen.getByRole('dialog')).getByRole('button', { name: 'Use words' }),
      );
      await click('button', 'Use words');
      expect(dialogChoices()).toEqual(['Use words', 'Walk away', 'Ask for a break']);
    });

    it('saves the recorded wording exactly when the skill is left alone', async () => {
      const { log } = edit(gone, skills);
      await fireEvent.click(saveChanges());
      expect(log.students[0].episodes[1].skill).toBe('Ask for a break');
    });

    it('lists only the student skills when no skill was recorded', async () => {
      edit({ skill: '' }, skills);
      await click('button', 'Used a skill');
      expect(dialogChoices()).toEqual(skills);
    });
  });
});

describe('RecordScreen editing a saved episode on a phone', () => {
  it('opens on the outcome step with the saved answers summarised, earlier steps reachable and Delete episode still offered', async () => {
    setViewportWide(false);
    const log = new StudentLog(createLogStorage(new MemoryStore()));
    const episode: Episode = {
      id: 'e1',
      setting: 'recess',
      justBefore: 'P',
      hit: true,
      skill: 'Use words',
      localDateTime: '2026-03-01T14:30',
    };
    log.addStudent({ ...sam, episodes: [episode] });
    render(RecordScreen, {
      log,
      router: createRouter(window),
      notices: createNotices(),
      student: log.students[0],
      episode,
    });
    expect(screen.getByRole('group', { name: 'What did the student do?' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'What was happening?' })).toBeNull();
    expect(screen.getByText('Recess')).toBeInTheDocument();
    expect(screen.getByText(JUST_BEFORE_LABELS.P)).toBeInTheDocument();
    expect(screen.getByText(outcomeText(episode))).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: /Setting/ }));
    expect(screen.getByRole('group', { name: 'What was happening?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete episode' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Recess' })).toBeChecked();
  });
});

describe('RecordScreen leave guard', () => {
  const saved: Episode = {
    id: 'e1',
    setting: 'recess',
    justBefore: 'P',
    hit: true,
    skill: 'Use words',
    localDateTime: '2026-03-01T14:30',
  };
  const studentRoute = { name: 'student', studentId: 's1' } as const;
  const routers: Router[] = [];

  afterEach(() => {
    routers.splice(0).forEach((r) => r.destroy());
  });

  function mount(opts: { editing?: boolean } = {}) {
    window.history.replaceState(null, '', '#/students/s1/record');
    const log = new StudentLog(createLogStorage(new MemoryStore()));
    log.addStudent({ ...sam, episodes: opts.editing ? [saved] : [] });
    const router = createRouter(window);
    routers.push(router);
    const view = render(RecordScreen, {
      log,
      router,
      notices: createNotices(),
      student: log.students[0],
      episode: opts.editing ? log.students[0].episodes[0] : undefined,
      now: () => NOW,
    });
    return { ...view, log, router };
  }

  const dialog = () => screen.queryByRole('dialog', { name: 'Leave without saving?' });
  const beforeUnloadPrevented = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  const settle = async (p: Promise<boolean>) => {
    let value: boolean | undefined;
    void p.then((v) => (value = v));
    await tick();
    await tick();
    return value;
  };

  it('asks before leaving once a setting is chosen, and Keep recording stays with the draft intact', async () => {
    const { router } = mount();
    await click('radio', 'Recess');
    const nav = router.navigate(studentRoute);
    await tick();
    expect(dialog()).toBeInTheDocument();
    expect(await settle(nav)).toBeUndefined();
    await click('button', 'Keep recording');
    expect(await nav).toBe(false);
    expect(router.current).toEqual({ name: 'record', studentId: 's1' });
    expect(screen.getByRole('radio', { name: 'Recess' })).toBeChecked();
  });

  it('leaves and writes nothing when Discard episode is chosen', async () => {
    const { router, log } = mount();
    await click('radio', 'Recess');
    const nav = router.navigate(studentRoute);
    await tick();
    await click('button', 'Discard episode');
    expect(await nav).toBe(true);
    expect(log.students[0].episodes).toHaveLength(0);
  });

  it('asks before a typed hash change leaves an unsaved draft', async () => {
    mount();
    await click('radio', 'Recess');
    window.location.hash = '#/';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await tick();
    expect(dialog()).toBeInTheDocument();
  });

  it('navigates without asking on a fresh draft', async () => {
    const { router } = mount();
    const nav = router.navigate(studentRoute);
    await tick();
    expect(dialog()).not.toBeInTheDocument();
    expect(await nav).toBe(true);
  });

  it('navigates without asking after Save episode', async () => {
    const { router } = mount();
    await fillComplete();
    await fireEvent.click(save());
    const nav = router.navigate(studentRoute);
    await tick();
    expect(dialog()).not.toBeInTheDocument();
    expect(await nav).toBe(true);
  });

  it('navigates without asking after Clear episode', async () => {
    const { router } = mount();
    await click('radio', 'Recess');
    await click('button', 'Clear episode');
    const nav = router.navigate(studentRoute);
    await tick();
    expect(dialog()).not.toBeInTheDocument();
    expect(await nav).toBe(true);
  });

  it('navigates without asking from an unchanged edit', async () => {
    const { router } = mount({ editing: true });
    const nav = router.navigate(studentRoute);
    await tick();
    expect(dialog()).not.toBeInTheDocument();
    expect(await nav).toBe(true);
  });

  it('asks before leaving an edit whose Hit has been changed', async () => {
    const { router } = mount({ editing: true });
    await click('checkbox', 'Hit');
    void router.navigate(studentRoute);
    await tick();
    expect(dialog()).toBeInTheDocument();
  });

  it('prevents the browser unload only while the draft is unsaved', async () => {
    mount();
    expect(beforeUnloadPrevented()).toBe(false);
    await click('radio', 'Recess');
    expect(beforeUnloadPrevented()).toBe(true);
    await click('button', 'Clear episode');
    expect(beforeUnloadPrevented()).toBe(false);
  });

  it('releases a pending leave decision and its guard when the screen unmounts', async () => {
    const { router } = mount();
    await click('radio', 'Recess');
    const nav = router.navigate(studentRoute);
    await tick();
    cleanup();
    expect(await nav).toBe(false);
    expect(beforeUnloadPrevented()).toBe(false);
    expect(await router.navigate(studentRoute)).toBe(true);
  });
});
