import type { Student } from './model';
import { displayedRange, emptyRangeMessage, episodesInRange } from './report-range';
import type { ReportRange } from './report-range';
import {
  CHART_KINDS,
  chartBuckets,
  entryRows,
  settingJustBeforeRows,
  summaryCounts,
} from './report-figures';
import type {
  ChartBucket,
  ChartKind,
  EntryRow,
  SettingJustBeforeRow,
  SummaryCount,
} from './report-figures';
import { chartText } from './report-charts';
import type { ChartText } from './report-charts';
import { findingAndSuggestion } from './report-findings';
import { skillsSection } from './report-skills';
import type { SkillsSection } from './report-skills';

export interface ReportNames {
  fullName: string;
  displayName: string;
}

/** Trims both; fullName falls back to the label, displayName to the label when no first name. */
export function reportNames(first: string, last: string, label: string): ReportNames {
  const firstName = first.trim();
  const lastName = last.trim();
  return {
    fullName: [firstName, lastName].filter(Boolean).join(' ') || label,
    displayName: firstName || label,
  };
}

export interface ReportChartData {
  kind: ChartKind;
  buckets: ChartBucket[];
  text: ChartText;
}

export interface ReportContent {
  range: { from: string; through: string };
  counts: SummaryCount[];
  finding: string;
  suggestion: string;
  skills: SkillsSection | null;
  charts: ReportChartData[];
  settingJustBefore: SettingJustBeforeRow[];
  entries: EntryRow[];
}

export type ReportView =
  | { kind: 'no-episodes' }
  | { kind: 'empty-range'; message: string }
  | { kind: 'report'; content: ReportContent };

export function reportView(
  student: Student,
  range: ReportRange,
  names: ReportNames,
  locale?: string,
): ReportView {
  if (student.episodes.length === 0) return { kind: 'no-episodes' };
  const inRange = episodesInRange(student.episodes, range);
  // The chart, findings and displayed-range functions all assume a non-empty list.
  if (inRange.length === 0) return { kind: 'empty-range', message: emptyRangeMessage(range) };
  const { finding, suggestion } = findingAndSuggestion(inRange);
  return {
    kind: 'report',
    content: {
      range: displayedRange(range, inRange),
      counts: summaryCounts(inRange),
      finding,
      suggestion,
      skills:
        student.skills.length > 0
          ? skillsSection(inRange, student.skills, names.displayName)
          : null,
      charts: CHART_KINDS.map((kind) => ({
        kind,
        buckets: chartBuckets(inRange, kind),
        text: chartText(inRange, kind),
      })),
      settingJustBefore: settingJustBeforeRows(inRange),
      entries: entryRows(inRange, locale),
    },
  };
}
