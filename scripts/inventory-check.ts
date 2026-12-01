export interface InventoryRow {
  section: string;
  behavior: string;
  verdict: string;
  rebuild: string;
  reason: string;
}

export interface SuccessMeasure {
  number: number;
  text: string;
}

export interface InventorySources {
  exists(repoPath: string): 'file' | 'dir' | false;
  read(repoPath: string): string;
}

const LEAD_DECISIONS_PATH = '.artifacts/etwilson/lead-decisions.md';
const DESIGN_BRIEF_PATH = 'docs/design-brief.md';
const PATH_PREFIXES = ['src/', 'e2e/', 'scripts/', 'docs/', 'guides/', '.artifacts/'];
const VERDICTS = ['present', 'moved', 'changed-for-a-recorded-reason', 'missing'];
const TEST_FILE = /^(?:e2e\/.+\.e2e\.ts|scripts\/.+\.test\.ts)$/;
const ROW_HEADER = ['Behavior', 'Verdict', 'In the rebuild', 'Reason'];

interface LocatedRow extends InventoryRow {
  line: number;
}

function splitCells(line: string): string[] {
  const cells = line
    .replace(/\\\|/g, '\u0000')
    .split('|')
    .map((c) => c.replaceAll('\u0000', '|').trim());
  return cells.slice(1, cells.at(-1) === '' ? -1 : undefined);
}

function locateRows(markdown: string): LocatedRow[] {
  const rows: LocatedRow[] = [];
  const lines = markdown.split('\n');
  let section = '';
  let columns: number[] | null = null;
  lines.forEach((raw, line) => {
    const text = raw.trim();
    const heading = /^###\s+(.*)$/.exec(text);
    if (heading) section = heading[1];
    if (!text.startsWith('|')) {
      columns = null;
      return;
    }
    const cells = splitCells(text);
    if (!columns) {
      const idx = ROW_HEADER.map((name) => cells.indexOf(name));
      if (cells.length === ROW_HEADER.length && idx.every((i) => i >= 0)) columns = idx;
      return;
    }
    if (cells.every((c) => /^:?-+:?$/.test(c))) return;
    const [b, v, r, why] = columns;
    rows.push({
      line,
      section,
      behavior: cells[b] ?? '',
      verdict: cells[v] ?? '',
      rebuild: cells[r] ?? '',
      reason: cells[why] ?? '',
    });
  });
  return rows;
}

export function parseInventoryRows(markdown: string): InventoryRow[] {
  return locateRows(markdown).map((row) => ({
    section: row.section,
    behavior: row.behavior,
    verdict: row.verdict,
    rebuild: row.rebuild,
    reason: row.reason,
  }));
}

export function parseSuccessMeasures(markdown: string): SuccessMeasure[] {
  const measures: SuccessMeasure[] = [];
  let inSection = false;
  for (const raw of markdown.split('\n')) {
    if (/^##\s/.test(raw)) inSection = /^##\s+Success measures\s*$/.test(raw);
    else if (inSection) {
      const m = /^(\d+)\.\s/.exec(raw);
      if (m) measures.push({ number: Number(m[1]), text: raw.trim() });
    }
  }
  return measures;
}

function backticked(text: string): string[] {
  return [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
}

const isRepoPath = (token: string) => PATH_PREFIXES.some((p) => token.startsWith(p));

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWholeWord(haystack: string, word: string): boolean {
  return new RegExp(`(?<![A-Za-z0-9_$])${escapeRegExp(word)}(?![A-Za-z0-9_$])`).test(haystack);
}

function containsSymbol(content: string, symbol: string): boolean {
  if (/^[\w$]+(?:\.[\w$]+)+$/.test(symbol)) {
    return symbol.split('.').every((segment) => hasWholeWord(content, segment));
  }
  return hasWholeWord(content, symbol);
}

function headings(sources: InventorySources, path: string, levels: RegExp): string[] | null {
  if (sources.exists(path) !== 'file') return null;
  return sources
    .read(path)
    .split('\n')
    .map((l) => levels.exec(l)?.[1].trim())
    .filter((h): h is string => h !== undefined);
}

export function inventoryProblems(markdown: string, sources: InventorySources): string[] {
  const problems: string[] = [];
  const rows = locateRows(markdown);
  const rowLines = new Set(rows.map((r) => r.line));
  const leadHeadings = headings(sources, LEAD_DECISIONS_PATH, /^##\s+(.*)$/);
  const briefHeadings = headings(sources, DESIGN_BRIEF_PATH, /^#{2,3}\s+(.*)$/);

  const checkPaths = (text: string, where: string) => {
    for (const token of new Set(backticked(text).filter(isRepoPath))) {
      const found = sources.exists(token);
      const wantsDir = token.endsWith('/');
      if (wantsDir ? found !== 'dir' : !found) {
        problems.push(
          `${where}: cited path \`${token}\` does not exist${wantsDir ? ' as a directory' : ''}`,
        );
      }
    }
  };

  const checkPointers = (text: string, where: string) => {
    for (const m of text.matchAll(/lead decisions: `([^`]+)`/g)) {
      const x = m[1];
      const ok = leadHeadings?.some((h) => h === x || h.startsWith(`${x} `));
      if (!ok)
        problems.push(
          `${where}: lead decisions pointer \`${x}\` matches no heading in ${LEAD_DECISIONS_PATH}`,
        );
    }
    for (const m of text.matchAll(/design brief: `([^`]+)`/g)) {
      if (!briefHeadings?.includes(m[1])) {
        problems.push(
          `${where}: design brief pointer \`${m[1]}\` matches no heading in ${DESIGN_BRIEF_PATH}`,
        );
      }
    }
  };

  for (const row of rows) {
    const where = `${row.section} / "${row.behavior}"`;
    checkPaths(`${row.behavior} ${row.rebuild} ${row.reason}`, where);
    checkPointers(row.reason, where);

    const verdict = row.verdict.replaceAll('`', '');
    if (!VERDICTS.includes(verdict)) problems.push(`${where}: unknown verdict \`${verdict}\``);
    if (verdict !== 'present' && row.reason === '') {
      problems.push(`${where}: verdict \`${verdict}\` needs a Reason`);
    }
    if (verdict === 'missing' && !/lead decisions: `[^`]+`/.test(row.reason)) {
      problems.push(`${where}: verdict \`missing\` has no lead decisions pointer in its Reason`);
    }

    const tokens = backticked(row.rebuild);
    const cited = tokens
      .filter(isRepoPath)
      .filter((p) => sources.exists(p) === 'file')
      .map((p) => sources.read(p));
    if (cited.length > 0) {
      for (const symbol of tokens.filter((t) => !isRepoPath(t))) {
        if (!cited.some((content) => containsSymbol(content, symbol))) {
          problems.push(`${where}: \`${symbol}\` occurs in none of the files this row cites`);
        }
      }
    }
  }

  markdown.split('\n').forEach((line, i) => {
    if (rowLines.has(i)) return;
    checkPaths(line, `line ${i + 1}`);
    checkPointers(line, `line ${i + 1}`);
  });

  for (const measure of parseSuccessMeasures(markdown)) {
    const where = `Success measure ${measure.number}`;
    const text = measure.text;
    if (/observed/i.test(text)) {
      const files = backticked(text).filter((t) => TEST_FILE.test(t));
      const titles = [...text.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
      if (files.length === 0 || titles.length === 0) {
        problems.push(
          `${where}: "Observed" must name a test file and at least one quoted test title`,
        );
        continue;
      }
      const contents = files
        .filter((f) => sources.exists(f) === 'file')
        .map((f) => sources.read(f));
      for (const title of titles) {
        if (!contents.some((c) => c.includes(title))) {
          problems.push(`${where}: test title "${title}" does not occur in ${files.join(', ')}`);
        }
      }
    } else if (/needs a human/i.test(text) && !/nearest stand-in/i.test(text)) {
      problems.push(`${where}: "Needs a human" must name a nearest stand-in`);
    }
  }

  return problems;
}
