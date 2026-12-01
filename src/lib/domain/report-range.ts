import type { Episode, LocalDateTime } from './model';
import { localDateOf, sortEpisodesOldestFirst } from './report-categories';

/** Inclusive local calendar dates 'YYYY-MM-DD'; '' means unbounded on that side. */
export interface ReportRange {
  from: string;
  through: string;
}

export function episodesInRange(episodes: readonly Episode[], range: ReportRange): Episode[] {
  return sortEpisodesOldestFirst(episodes).filter((episode) => {
    const date = localDateOf(episode);
    return (
      (range.from === '' || date >= range.from) && (range.through === '' || date <= range.through)
    );
  });
}

export function defaultRange(episodes: readonly Episode[]): ReportRange {
  if (episodes.length === 0) return { from: '', through: '' };
  const sorted = sortEpisodesOldestFirst(episodes);
  return { from: localDateOf(sorted[0]), through: localDateOf(sorted[sorted.length - 1]) };
}

export function emptyRangeMessage(range: ReportRange): string {
  return range.from !== '' && range.through !== '' && range.from > range.through
    ? 'Choose an end date on or after the start date'
    : 'No entries in this date range';
}

export function displayedRange(
  range: ReportRange,
  inRange: readonly Episode[],
): { from: string; through: string } {
  const sorted = sortEpisodesOldestFirst(inRange);
  return {
    from: range.from !== '' ? range.from : localDateOf(sorted[0]),
    through: range.through !== '' ? range.through : localDateOf(sorted[sorted.length - 1]),
  };
}

// Wall-clock fields go through Date.UTC and are formatted in UTC so the host
// time zone (and daylight-saving gaps) can never shift what the teacher typed.
export function formatLocalDate(date: string, locale?: string): string {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}

export function formatLocalTime(value: LocalDateTime, locale?: string): string {
  const [year, month, day, hour, minute] = value.split(/[-T:]/).map(Number);
  return new Intl.DateTimeFormat(locale, { timeStyle: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day, hour, minute)),
  );
}
