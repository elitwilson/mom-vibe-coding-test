import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/svelte';
import ReportSkills from './ReportSkills.svelte';
import type { SkillsSection } from '../../domain/report-skills';

const full: SkillsSection = {
  heading: 'Skills Pat is working on',
  teaching: 'Ask for a break and count to five',
  rows: [
    {
      skill: 'Ask for a break',
      whereAndWhen: 'In the classroom in the morning',
      usedWithoutHitting: 2,
      hitAndAlsoTried: 0,
    },
    {
      skill: 'Count to five',
      whereAndWhen: 'At recess in the afternoon',
      usedWithoutHitting: 1,
      hitAndAlsoTried: 3,
    },
  ],
  effort: 'EFFORT TEXT',
  practice: 'PRACTICE TEXT',
  noAttempts: 'NO ATTEMPTS TEXT',
};

const follows = (a: Node, b: Node) =>
  Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

describe('ReportSkills', () => {
  it('names the section by its heading and shows the teaching paragraph', () => {
    render(ReportSkills, { section: full });
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Skills Pat is working on');
    // Only the section carries the heading's name, so the page has no duplicate landmark names.
    expect(screen.getByRole('region', { name: 'Skills Pat is working on' }).tagName).toBe(
      'SECTION',
    );
    expect(screen.getByText('Ask for a break and count to five')).toBeInTheDocument();
  });

  it('shows a table with the skills column headers and one row per item', () => {
    render(ReportSkills, { section: full });
    const table = screen.getByRole('table', { name: 'Where and when each skill was recorded' });
    expect(
      screen.getByRole('region', { name: 'Where and when each skill was recorded' }),
    ).toContainElement(table);
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Skill', 'Where and when', 'Used without hitting', 'Hit and also tried the skill']);
    const rows = within(table).getAllByRole('row').slice(1);
    expect(
      rows.map((r) =>
        within(r)
          .getAllByRole('cell')
          .map((c) => c.textContent),
      ),
    ).toEqual([
      ['Ask for a break', 'In the classroom in the morning', '2', '0'],
      ['Count to five', 'At recess in the afternoon', '1', '3'],
    ]);
  });

  it('shows the effort, practice and no-attempts paragraphs after the table, in that order', () => {
    render(ReportSkills, { section: full });
    const order = [
      screen.getByRole('table'),
      screen.getByText('EFFORT TEXT'),
      screen.getByText('PRACTICE TEXT'),
      screen.getByText('NO ATTEMPTS TEXT'),
    ];
    for (let i = 0; i < order.length - 1; i++) expect(follows(order[i], order[i + 1])).toBe(true);
  });

  it('renders no table and no effort or practice paragraph when there are no rows', () => {
    render(ReportSkills, {
      section: { ...full, rows: [], effort: null, practice: null },
    });
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText('EFFORT TEXT')).toBeNull();
    expect(screen.queryByText('PRACTICE TEXT')).toBeNull();
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
    expect(screen.getByText('Ask for a break and count to five')).toBeInTheDocument();
    expect(screen.getByText('NO ATTEMPTS TEXT')).toBeInTheDocument();
  });

  it('renders no no-attempts paragraph when noAttempts is null', () => {
    render(ReportSkills, { section: { ...full, noAttempts: null } });
    expect(screen.queryByText('NO ATTEMPTS TEXT')).toBeNull();
    expect(screen.getByText('EFFORT TEXT')).toBeInTheDocument();
  });
});
