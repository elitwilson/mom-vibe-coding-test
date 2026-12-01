import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import StaffSheet from './StaffSheet.svelte';
import {
  DEFAULT_EPISODE_DESCRIPTION,
  JUST_BEFORE_CODES,
  JUST_BEFORE_LABELS,
  SETTING_CODES,
  SETTING_LABELS,
  type Student,
} from '../domain/model';
import { staffSheetHeaderLine } from '../domain/staff-sheet';

const FIXED_SENTENCE =
  'Watch for successful skill use even when no hitting occurs. Check Hit and one skill if both happened. For notes, use the back and write the episode number beside each note.';

const sam: Student = {
  id: 's1',
  label: 'Student A',
  skills: ['Use words', 'Ask for a break'],
  episodeDescription: 'ignored',
  episodes: [],
};

function show(description = 'Line one\nLine two', setting = '') {
  return render(StaffSheet, { student: sam, description, setting });
}

const groups = () => screen.getAllByRole('group');
const itemTexts = (list: HTMLElement) =>
  within(list)
    .getAllByRole('listitem')
    .map((li) => li.textContent);

describe('StaffSheet', () => {
  it('shows the title, header line, episode question, description and fixed sentence in order', () => {
    const { container } = show('Line one\nLine two', 'Recess');
    const title = screen.getByRole('heading', {
      level: 2,
      name: 'Safe Hands Log · Staff recording sheet',
    });
    const header = screen.getByText(staffSheetHeaderLine('Student A', 'Recess'), {
      normalizer: (t) => t,
    });
    const question = screen.getByText('What counts as one episode?');
    const description = screen.getByText(
      (_, el) => el?.tagName === 'P' && el.textContent === 'Line one\nLine two',
    );
    const sentence = screen.getByText(FIXED_SENTENCE);
    const first = groups()[0];
    const ordered = [title, header, question, description, sentence, first];
    for (let i = 1; i < ordered.length; i++) {
      expect(
        ordered[i - 1].compareDocumentPosition(ordered[i]) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
    expect(container.querySelector('[data-print-root]')).not.toBeNull();
  });

  it('renders the header line without a setting when the setting is blank', () => {
    show('x', '  ');
    expect(
      screen.getByText('Student A  |  Date ____________', { normalizer: (t) => t }),
    ).toBeInTheDocument();
  });

  it('shows five episode boxes named Episode 1 to Episode 5', () => {
    show();
    expect(groups().map((g) => g.getAttribute('aria-labelledby'))).toHaveLength(5);
    expect(
      screen.getAllByRole('group', { name: /^Episode \d$/ }).map((g) => g.textContent),
    ).toHaveLength(5);
    for (let n = 1; n <= 5; n++) {
      expect(screen.getByRole('group', { name: `Episode ${n}` })).toBeInTheDocument();
    }
  });

  it('gives every box a time line, staff initials, the three column headings and their hints', () => {
    show();
    for (const box of groups()) {
      const b = within(box);
      expect(b.getByText('Time ____________')).toBeInTheDocument();
      expect(b.getByText('Staff initials ______')).toBeInTheDocument();
      expect(b.getByText('What was happening?')).toBeInTheDocument();
      expect(b.getByText('What happened just before?')).toBeInTheDocument();
      expect(b.getByText('What did the student do?')).toBeInTheDocument();
      expect(b.getByText('Used a skill')).toBeInTheDocument();
      expect(b.getAllByText('Check one')).toHaveLength(2);
      expect(b.getByText('Check one if used')).toBeInTheDocument();
    }
  });

  it('lists every setting, every just-before choice, Hit and the skills in stored order', () => {
    show();
    const lists = within(groups()[0]).getAllByRole('list');
    expect(lists).toHaveLength(4);
    expect(itemTexts(lists[0])).toEqual(SETTING_CODES.map((c) => SETTING_LABELS[c]));
    expect(itemTexts(lists[1])).toEqual(JUST_BEFORE_CODES.map((c) => JUST_BEFORE_LABELS[c]));
    expect(itemTexts(lists[2])).toEqual(['Hit']);
    expect(itemTexts(lists[3])).toEqual(['Use words', 'Ask for a break']);
  });

  it('draws one decorative empty square before the text of every choice', () => {
    show();
    const items = within(groups()[0]).getAllByRole('listitem');
    expect(items.length).toBeGreaterThan(0);
    for (const li of items) {
      const squares = li.querySelectorAll('[aria-hidden="true"]');
      expect(squares).toHaveLength(1);
      expect(squares[0].textContent).toBe('');
      expect(li.firstElementChild).toBe(squares[0]);
    }
  });

  it('shows the default description when the editor text is blank', () => {
    show(' \n ');
    expect(
      screen.getByText(
        (_, el) => el?.tagName === 'P' && el.textContent === DEFAULT_EPISODE_DESCRIPTION,
      ),
    ).toBeInTheDocument();
  });

  it('shows the trimmed description with interior line breaks preserved', () => {
    show('  Line one\nLine two \n');
    expect(
      screen.getByText((_, el) => el?.tagName === 'P' && el.textContent === 'Line one\nLine two'),
    ).toBeInTheDocument();
  });
});
