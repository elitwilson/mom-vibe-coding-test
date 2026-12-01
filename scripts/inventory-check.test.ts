import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  inventoryProblems,
  parseInventoryRows,
  parseSuccessMeasures,
  type InventorySources,
} from './inventory-check.ts';

const HEADER = '| Behavior | Verdict | In the rebuild | Reason |\n| --- | --- | --- | --- |';

function sourcesFrom(files: Record<string, string>, dirs: string[] = []): InventorySources {
  return {
    exists: (p) => (p in files ? 'file' : dirs.includes(p) ? 'dir' : false),
    read: (p) => files[p],
  };
}

function inventory(rows: string[], measures = ''): string {
  return `# Title\n\n## Part\n\n### Topic\n\n${HEADER}\n${rows.join('\n')}\n\n${measures}`;
}

const LEAD = '## 2026-12-01 — original behavior inventory (asked by: inventory audit)\n\nbody';
const BRIEF = "# Brief\n\n## Words\n\n### Student — one student's page\n";
const base = {
  '.artifacts/etwilson/lead-decisions.md': LEAD,
  'docs/design-brief.md': BRIEF,
};

describe('parseInventoryRows', () => {
  it('reads every data row of a table with the inventory header, by column name, with its section', () => {
    const md = inventory([
      '| Does a | present | `src/a.ts` | |',
      '| Does b | moved | `src/b.ts` | Moved. |',
    ]);
    expect(parseInventoryRows(md)).toEqual([
      {
        section: 'Topic',
        behavior: 'Does a',
        verdict: 'present',
        rebuild: '`src/a.ts`',
        reason: '',
      },
      {
        section: 'Topic',
        behavior: 'Does b',
        verdict: 'moved',
        rebuild: '`src/b.ts`',
        reason: 'Moved.',
      },
    ]);
  });

  it('ignores tables whose header is not the inventory header', () => {
    const md = '### X\n\n| Other | Cols |\n| --- | --- |\n| a | b |\n';
    expect(parseInventoryRows(md)).toEqual([]);
  });
});

describe('parseSuccessMeasures', () => {
  it('reads the numbered items under Success measures up to the next heading', () => {
    const md =
      '## Success measures\n\nintro\n\n1. **One.** Text one.\n2. **Two.** Text two.\n\n## Missing\n\n3. not a measure\n';
    expect(parseSuccessMeasures(md)).toEqual([
      { number: 1, text: '1. **One.** Text one.' },
      { number: 2, text: '2. **Two.** Text two.' },
    ]);
  });
});

describe('inventoryProblems', () => {
  it('reports a cited src file that does not exist, naming section, behavior and path', () => {
    const md = inventory(['| Opens the thing | present | `src/gone.ts` | |']);
    const [problem, ...rest] = inventoryProblems(md, sourcesFrom(base));
    expect(rest).toEqual([]);
    expect(problem).toContain('Topic');
    expect(problem).toContain('Opens the thing');
    expect(problem).toContain('src/gone.ts');
  });

  it('reports a path cited outside the table rows when it does not exist', () => {
    const md = inventory([], 'See `docs/nowhere.md` for more.');
    expect(inventoryProblems(md, sourcesFrom(base)).join('\n')).toContain('docs/nowhere.md');
  });

  it('reports a directory citation that is an existing file instead', () => {
    const md = inventory(['| X | present | `src/lib/` | |']);
    expect(inventoryProblems(md, sourcesFrom({ ...base, 'src/lib/': 'x' })).join('\n')).toContain(
      'src/lib/',
    );
  });

  it('reports a cited symbol that no cited file contains', () => {
    const md = inventory(['| X | present | `src/a.ts` (`chartBuckets`) | |']);
    const problems = inventoryProblems(
      md,
      sourcesFrom({ ...base, 'src/a.ts': 'const other = 1;' }),
    );
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('chartBuckets');
  });

  it('reports a symbol that occurs only as part of a longer identifier', () => {
    const md = inventory(['| X | present | `src/a.ts` (`clear`) | |']);
    const problems = inventoryProblems(
      md,
      sourcesFrom({ ...base, 'src/a.ts': 'function clearSkill() {}' }),
    );
    expect(problems.join('\n')).toContain('clear');
  });

  it("accepts a symbol that occurs in any one of the cell's cited files", () => {
    const md = inventory(['| X | present | `src/a.ts` (`foo`), `src/b.ts` | |']);
    const files = { ...base, 'src/a.ts': 'nothing', 'src/b.ts': 'export const foo = 1;' };
    expect(inventoryProblems(md, sourcesFrom(files))).toEqual([]);
  });

  it('accepts a dotted symbol whose segments each occur as whole words in the same cited file', () => {
    const md = inventory(['| X | present | `src/a.ts` (`IMPORT_MESSAGES.notALog`) | |']);
    const files = { ...base, 'src/a.ts': 'const IMPORT_MESSAGES = { notALog: "x" };' };
    expect(inventoryProblems(md, sourcesFrom(files))).toEqual([]);
  });

  it('accepts an at-rule token against a stylesheet containing it', () => {
    const md = inventory(['| X | present | `src/app.css` (`@page report`) | |']);
    const files = { ...base, 'src/app.css': '@page report {\n size: A4;\n}' };
    expect(inventoryProblems(md, sourcesFrom(files))).toEqual([]);
  });

  it('does not check symbols when the cell cites only directories', () => {
    const md = inventory(['| X | present | `src/lib/components/` (`anything`) | |']);
    expect(inventoryProblems(md, sourcesFrom(base, ['src/lib/components/']))).toEqual([]);
  });

  it('does not treat original file names or commit hashes as repository paths', () => {
    const md = inventory([
      '| X | present | `src/a.ts` | Was `No-Hitting-Log.html` at `aebd8ee`. |',
    ]);
    expect(inventoryProblems(md, sourcesFrom({ ...base, 'src/a.ts': '' }))).toEqual([]);
  });

  it('reports a lead decisions pointer that matches no heading', () => {
    const md = inventory([
      '| X | changed-for-a-recorded-reason | `src/a.ts` | lead decisions: `2030-01-01 — nothing` |',
    ]);
    const problems = inventoryProblems(md, sourcesFrom({ ...base, 'src/a.ts': '' }));
    expect(problems.join('\n')).toContain('2030-01-01 — nothing');
  });

  it('accepts a lead decisions pointer that is the start of a heading followed by a space', () => {
    const md = inventory([
      '| X | changed-for-a-recorded-reason | `src/a.ts` | lead decisions: `2026-12-01 — original behavior inventory` |',
    ]);
    expect(inventoryProblems(md, sourcesFrom({ ...base, 'src/a.ts': '' }))).toEqual([]);
  });

  it('rejects a lead decisions pointer that stops mid-word of a heading', () => {
    const md = inventory([
      '| X | changed-for-a-recorded-reason | `src/a.ts` | lead decisions: `2026-12-01 — original behavior inv` |',
    ]);
    expect(inventoryProblems(md, sourcesFrom({ ...base, 'src/a.ts': '' })).length).toBe(1);
  });

  it('reports a design brief pointer that is not a heading', () => {
    const md = inventory([
      '| X | changed-for-a-recorded-reason | `src/a.ts` | design brief: `Nonsense` |',
    ]);
    const problems = inventoryProblems(md, sourcesFrom({ ...base, 'src/a.ts': '' }));
    expect(problems.join('\n')).toContain('Nonsense');
  });

  it('accepts design brief pointers equal to a level-two or level-three heading', () => {
    const md = inventory([
      "| X | changed-for-a-recorded-reason | `src/a.ts` | design brief: `Words` and design brief: `Student — one student's page` |",
    ]);
    expect(inventoryProblems(md, sourcesFrom({ ...base, 'src/a.ts': '' }))).toEqual([]);
  });

  it('reports a missing row that has no lead decisions pointer', () => {
    const md = inventory(['| X | missing | none | Nobody wrote it down. |']);
    expect(inventoryProblems(md, sourcesFrom(base)).join('\n')).toContain('missing');
  });

  it('accepts a missing row that carries a lead decisions pointer', () => {
    const md = inventory([
      '| X | missing | none | lead decisions: `2026-12-01 — original behavior inventory` |',
    ]);
    expect(inventoryProblems(md, sourcesFrom(base))).toEqual([]);
  });

  it('reports a non-present row with an empty Reason', () => {
    const md = inventory(['| X | moved | `src/a.ts` | |']);
    const problems = inventoryProblems(md, sourcesFrom({ ...base, 'src/a.ts': '' }));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('Reason');
  });

  it('reports an unknown verdict', () => {
    const md = inventory(['| X | sort-of | `src/a.ts` | because |']);
    const problems = inventoryProblems(md, sourcesFrom({ ...base, 'src/a.ts': '' }));
    expect(problems.join('\n')).toContain('sort-of');
  });

  it('accepts a non-present row whose Reason is a plain sentence and a directory citation without symbols', () => {
    const md = inventory([
      '| X | changed-for-a-recorded-reason | `src/lib/components/` | Done differently on purpose. |',
    ]);
    expect(inventoryProblems(md, sourcesFrom(base, ['src/lib/components/']))).toEqual([]);
  });
});

describe('inventoryProblems for success measures', () => {
  const e2e = { ...base, 'e2e/a.e2e.ts': "test('a hit takes four taps', () => {});" };
  const measures = (items: string[]) =>
    `## Success measures\n\n${items.join('\n')}\n\n## Missing\n`;

  it('accepts an observed measure naming an existing e2e file and a title it contains', () => {
    const md = inventory(
      [],
      measures(['2. Observed, by `e2e/a.e2e.ts` ("a hit takes four taps").']),
    );
    expect(inventoryProblems(md, sourcesFrom(e2e))).toEqual([]);
  });

  it('reports an observed measure whose e2e file does not exist', () => {
    const md = inventory(
      [],
      measures(['2. Observed, by `e2e/nope.e2e.ts` ("a hit takes four taps").']),
    );
    expect(inventoryProblems(md, sourcesFrom(e2e)).join('\n')).toContain('e2e/nope.e2e.ts');
  });

  it('reports an observed measure whose quoted title is not in the named file', () => {
    const md = inventory(
      [],
      measures(['2. Observed, by `e2e/a.e2e.ts` ("a skill takes nine taps").']),
    );
    const problems = inventoryProblems(md, sourcesFrom(e2e));
    expect(problems.join('\n')).toContain('a skill takes nine taps');
    expect(problems.join('\n')).toContain('2');
  });

  it('reports an observed measure that names no e2e file or no title', () => {
    const md = inventory([], measures(['2. Observed, by hand.']));
    expect(inventoryProblems(md, sourcesFrom(e2e))).toHaveLength(1);
  });

  it('reports a needs-a-human measure with no nearest stand-in', () => {
    const md = inventory([], measures(['6. Needs a human.']));
    expect(inventoryProblems(md, sourcesFrom(e2e)).join('\n')).toContain('6');
  });

  it('accepts a needs-a-human measure that names a nearest stand-in', () => {
    const md = inventory([], measures(['6. Needs a human. Nearest stand-in: this inventory.']));
    expect(inventoryProblems(md, sourcesFrom(e2e))).toEqual([]);
  });
});

describe('the shipped inventory', () => {
  it('the shipped inventory resolves against the repository', () => {
    const root = resolve(import.meta.dirname, '..');
    const sources: InventorySources = {
      exists(p) {
        const full = resolve(root, p);
        if (!existsSync(full)) return false;
        return statSync(full).isDirectory() ? 'dir' : 'file';
      },
      read: (p) => readFileSync(resolve(root, p), 'utf8'),
    };
    const markdown = readFileSync(resolve(root, 'docs/original-inventory.md'), 'utf8');
    expect(inventoryProblems(markdown, sources)).toEqual([]);
  });
});
