import type { Episode } from './model';
import { JUST_BEFORE_LABELS, SETTING_LABELS } from './model';
import type { ReportDay, ReportOutcome } from './report-categories';
import {
  REPORT_DAYS,
  REPORT_JUST_BEFORE_CODES,
  REPORT_SETTING_CODES,
  TIME_GROUPS,
  outcomeOf,
  sortEpisodesOldestFirst,
  timeGroupOf,
  weekdayOf,
} from './report-categories';
import { formatLocalDate, formatLocalTime } from './report-range';

export type SummaryCountLabel =
  'Logged episodes' | 'Hit only' | 'Used a skill without hitting' | 'Hit and also tried a skill';
export interface SummaryCount {
  label: SummaryCountLabel;
  count: number;
}

export function summaryCounts(episodes: readonly Episode[]): SummaryCount[] {
  const countOf = (outcome: ReportOutcome) =>
    episodes.filter((episode) => outcomeOf(episode) === outcome).length;
  return [
    { label: 'Logged episodes', count: episodes.length },
    { label: 'Hit only', count: countOf('Hit only') },
    { label: 'Used a skill without hitting', count: countOf('Used a skill without hitting') },
    { label: 'Hit and also tried a skill', count: countOf('Hit and also tried a skill') },
  ];
}

export type ChartKind = 'day' | 'time' | 'setting' | 'before';
export const CHART_KINDS: readonly ChartKind[] = ['day', 'time', 'setting', 'before'];
export interface ChartBucket {
  label: string;
  count: number;
}

function categoryLabelOf(episode: Episode, kind: ChartKind): string {
  switch (kind) {
    case 'day':
      return weekdayOf(episode);
    case 'time':
      return timeGroupOf(episode);
    case 'setting':
      return SETTING_LABELS[episode.setting];
    case 'before':
      return JUST_BEFORE_LABELS[episode.justBefore];
  }
}

function categoryLabels(kind: ChartKind): readonly string[] {
  switch (kind) {
    case 'day':
      return REPORT_DAYS;
    case 'time':
      return TIME_GROUPS;
    case 'setting':
      return REPORT_SETTING_CODES.map((code) => SETTING_LABELS[code]);
    case 'before':
      return REPORT_JUST_BEFORE_CODES.map((code) => JUST_BEFORE_LABELS[code]);
  }
}

export function chartBuckets(episodes: readonly Episode[], kind: ChartKind): ChartBucket[] {
  const counts = new Map<string, number>();
  for (const episode of episodes) {
    const label = categoryLabelOf(episode, kind);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return categoryLabels(kind).map((label) => ({ label, count: counts.get(label) ?? 0 }));
}

/**
 * Categories with at least one episode, in the order each first appears over
 * oldest-first episodes, then stable-sorted by count descending. Captions and
 * guidance read ties in this order, which differs from the chart's category order.
 */
export function rankedCategories(episodes: readonly Episode[], kind: ChartKind): ChartBucket[] {
  const counts = new Map<string, number>();
  for (const episode of sortEpisodesOldestFirst(episodes)) {
    const label = categoryLabelOf(episode, kind);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}

export interface SettingJustBeforeRow {
  setting: string;
  justBefore: string;
  hitOnly: number;
  skillOnly: number;
  both: number;
  total: number;
}

export function settingJustBeforeRows(episodes: readonly Episode[]): SettingJustBeforeRow[] {
  const rows = new Map<string, SettingJustBeforeRow>();
  for (const episode of sortEpisodesOldestFirst(episodes)) {
    const key = `${episode.setting}|${episode.justBefore}`;
    let row = rows.get(key);
    if (!row) {
      row = {
        setting: SETTING_LABELS[episode.setting],
        justBefore: JUST_BEFORE_LABELS[episode.justBefore],
        hitOnly: 0,
        skillOnly: 0,
        both: 0,
        total: 0,
      };
      rows.set(key, row);
    }
    const outcome = outcomeOf(episode);
    if (outcome === 'Hit only') row.hitOnly += 1;
    else if (outcome === 'Used a skill without hitting') row.skillOnly += 1;
    else row.both += 1;
    row.total += 1;
  }
  return [...rows.values()].sort((a, b) => b.total - a.total);
}

export interface EntryRow {
  date: string;
  weekday: ReportDay;
  time: string;
  setting: string;
  justBefore: string;
  outcome: ReportOutcome;
  skill: string;
}

export function entryRows(episodes: readonly Episode[], locale?: string): EntryRow[] {
  return sortEpisodesOldestFirst(episodes).map((episode) => ({
    date: formatLocalDate(episode.localDateTime.slice(0, 10), locale),
    weekday: weekdayOf(episode),
    time: formatLocalTime(episode.localDateTime, locale),
    setting: SETTING_LABELS[episode.setting],
    justBefore: JUST_BEFORE_LABELS[episode.justBefore],
    outcome: outcomeOf(episode),
    skill: episode.skill,
  }));
}
