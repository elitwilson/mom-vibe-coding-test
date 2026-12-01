import type { Episode, JustBeforeCode, SettingCode } from './model';
import { SETTING_CODES } from './model';

export type ReportDay =
  'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
export const REPORT_DAYS: readonly ReportDay[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export type TimeGroup =
  'Before 9 a.m.' | '9–10 a.m.' | '10–11 a.m.' | '11 a.m.–noon' | 'Noon–1 p.m.' | '1 p.m. or later';
export const TIME_GROUPS: readonly TimeGroup[] = [
  'Before 9 a.m.',
  '9–10 a.m.',
  '10–11 a.m.',
  '11 a.m.–noon',
  'Noon–1 p.m.',
  '1 p.m. or later',
];

export const REPORT_SETTING_CODES: readonly SettingCode[] = SETTING_CODES;
/** The report lists Adult before Unknown, unlike the record screen's order. */
export const REPORT_JUST_BEFORE_CODES: readonly JustBeforeCode[] = [
  'T',
  'W',
  'L',
  'P',
  'O',
  'D',
  'U',
];

export type ReportOutcome =
  'Hit only' | 'Used a skill without hitting' | 'Hit and also tried a skill';
export const REPORT_OUTCOMES: readonly ReportOutcome[] = [
  'Hit only',
  'Used a skill without hitting',
  'Hit and also tried a skill',
];

export function localDateOf(episode: Episode): string {
  return episode.localDateTime.slice(0, 10);
}

export function timeGroupOf(episode: Episode): TimeGroup {
  const hour = Number(episode.localDateTime.slice(11, 13));
  return TIME_GROUPS[Math.min(5, Math.max(0, hour - 8))];
}

export function weekdayOf(episode: Episode): ReportDay {
  const [year, month, day] = localDateOf(episode).split('-').map(Number);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0 = Sunday
  return REPORT_DAYS[(utcDay + 6) % 7];
}

export function outcomeOf(episode: Episode): ReportOutcome {
  if (episode.hit) return episode.skill ? 'Hit and also tried a skill' : 'Hit only';
  return 'Used a skill without hitting';
}

export function sortEpisodesOldestFirst(episodes: readonly Episode[]): Episode[] {
  // 'YYYY-MM-DDTHH:MM' sorts chronologically as text; Array.sort is stable.
  return [...episodes].sort((a, b) =>
    a.localDateTime < b.localDateTime ? -1 : a.localDateTime > b.localDateTime ? 1 : 0,
  );
}

export function formatEnglishList(items: readonly string[]): string {
  return new Intl.ListFormat('en-US', { style: 'long', type: 'conjunction' }).format(items);
}
