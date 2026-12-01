import type { LocalDateTime, Student } from './model';

export function sortStudentsByLabel(students: readonly Student[]): Student[] {
  return [...students].sort((a, b) => {
    const byLabel = a.label.localeCompare(b.label, undefined, {
      sensitivity: 'base',
      numeric: true,
    });
    if (byLabel !== 0) return byLabel;
    return a.label < b.label ? -1 : a.label > b.label ? 1 : 0;
  });
}

export function episodeCountText(count: number): string {
  return count === 1 ? '1 episode' : `${count} episodes`;
}

/** Latest by wall-clock time, not by position in the array. */
export function lastEpisodeDateTime(student: Student): LocalDateTime | null {
  let latest: LocalDateTime | null = null;
  // 'YYYY-MM-DDTHH:MM' strings sort chronologically as text.
  for (const episode of student.episodes) {
    if (latest === null || episode.localDateTime > latest) latest = episode.localDateTime;
  }
  return latest;
}

/**
 * Built from the stored wall-clock fields and formatted in UTC, so the shown time never shifts
 * with the time zone (a local Date would move times inside a daylight-saving gap).
 */
export function formatLocalDateTime(value: LocalDateTime, locale?: string): string {
  const [year, month, day, hour, minute] = value.split(/[-T:]/).map(Number);
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day, hour, minute)));
}

export function lastEpisodeText(student: Student, locale?: string): string {
  const last = lastEpisodeDateTime(student);
  return last === null ? 'No episodes yet' : formatLocalDateTime(last, locale);
}
