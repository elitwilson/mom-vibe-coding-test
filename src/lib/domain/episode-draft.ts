import { createId } from './id';
import {
  isLocalDateTime,
  type Episode,
  type JustBeforeCode,
  type LocalDateTime,
  type SettingCode,
} from './model';

export type Clock = () => Date;

export interface EpisodeDraft {
  readonly setting: SettingCode | null;
  readonly justBefore: JustBeforeCode | null;
  readonly hit: boolean;
  /** '' when no skill is chosen. */
  readonly skill: string;
  /** null = not stamped yet. Otherwise the stamped or typed value, which may be invalid (e.g. '' after the teacher clears the field). */
  readonly localDateTime: string | null;
  /** The saved episode this draft edits; null for a new episode. */
  readonly original: Episode | null;
}

const defaultClock: Clock = () => new Date();

export function newDraft(): EpisodeDraft {
  return {
    setting: null,
    justBefore: null,
    hit: false,
    skill: '',
    localDateTime: null,
    original: null,
  };
}

export function draftFromEpisode(episode: Episode): EpisodeDraft {
  return {
    setting: episode.setting,
    justBefore: episode.justBefore,
    hit: episode.hit,
    skill: episode.skill,
    localDateTime: episode.localDateTime,
    original: episode,
  };
}

/** Local wall-clock time of `date`, truncated to the minute: 'YYYY-MM-DDTHH:MM'. */
export function toLocalDateTime(date: Date): LocalDateTime {
  const pad = (n: number, width = 2) => String(n).padStart(width, '0');
  return (
    `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}

// Stamps once; a value already there (even '' after the teacher cleared it) is kept.
function stamped(draft: EpisodeDraft, now: Clock): string {
  return draft.localDateTime ?? toLocalDateTime(now());
}

export function chooseSetting(
  draft: EpisodeDraft,
  setting: SettingCode,
  now: Clock = defaultClock,
): EpisodeDraft {
  return { ...draft, setting, localDateTime: stamped(draft, now) };
}

export function chooseJustBefore(
  draft: EpisodeDraft,
  justBefore: JustBeforeCode,
  now: Clock = defaultClock,
): EpisodeDraft {
  return { ...draft, justBefore, localDateTime: stamped(draft, now) };
}

export function setHit(draft: EpisodeDraft, hit: boolean): EpisodeDraft {
  return { ...draft, hit };
}

/** '' clears the skill. Not checked against the student's current skills. */
export function chooseSkill(draft: EpisodeDraft, skill: string): EpisodeDraft {
  return { ...draft, skill };
}

/** Explicit time from the "Episode date and time" field; stored as given. */
export function setTime(draft: EpisodeDraft, value: string): EpisodeDraft {
  return { ...draft, localDateTime: value };
}

export function isDraftComplete(draft: EpisodeDraft): boolean {
  return (
    draft.setting !== null &&
    draft.justBefore !== null &&
    isLocalDateTime(draft.localDateTime) &&
    (draft.hit || draft.skill !== '')
  );
}

/** New draft: anything entered. Edit draft: any value differs from `original`. Drives the leave guard. */
export function hasUnsavedChanges(draft: EpisodeDraft): boolean {
  const o = draft.original;
  if (o === null) {
    return (
      draft.setting !== null ||
      draft.justBefore !== null ||
      draft.hit ||
      draft.skill !== '' ||
      draft.localDateTime !== null
    );
  }
  return (
    draft.setting !== o.setting ||
    draft.justBefore !== o.justBefore ||
    draft.hit !== o.hit ||
    draft.skill !== o.skill ||
    draft.localDateTime !== o.localDateTime
  );
}

/** Throws RangeError when !isDraftComplete(draft). New id from makeId for a new draft; original.id for an edit. */
export function draftToEpisode(draft: EpisodeDraft, makeId: () => string = createId): Episode {
  if (
    !isDraftComplete(draft) ||
    draft.setting === null ||
    draft.justBefore === null ||
    draft.localDateTime === null
  ) {
    throw new RangeError('Episode draft is not complete');
  }
  return {
    id: draft.original ? draft.original.id : makeId(),
    setting: draft.setting,
    justBefore: draft.justBefore,
    hit: draft.hit,
    skill: draft.skill,
    localDateTime: draft.localDateTime,
  };
}
