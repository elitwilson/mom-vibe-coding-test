import { JUST_BEFORE_LABELS, SETTING_LABELS, type Episode } from './model';
import { formatLocalDateTime } from './student-summary';

export function outcomeText(episode: Pick<Episode, 'hit' | 'skill'>): string {
  if (episode.hit && episode.skill !== '') return `Hit + used skill: ${episode.skill}`;
  if (episode.skill !== '') return `Used skill: ${episode.skill}`;
  return 'Hit';
}

export function episodeSummary(episode: Episode, locale?: string): string {
  return [
    SETTING_LABELS[episode.setting],
    JUST_BEFORE_LABELS[episode.justBefore],
    outcomeText(episode),
    formatLocalDateTime(episode.localDateTime, locale),
  ].join(' · ');
}

export function episodeResultMessage(
  kind: 'new' | 'edit',
  outcome: 'saved' | 'kept-for-session',
  label: string,
  episode: Episode,
  locale?: string,
): string {
  const summary = episodeSummary(episode, locale);
  const lead =
    kind === 'new'
      ? outcome === 'saved'
        ? `Saved for ${label}`
        : 'Added for this session. Download the log before closing.'
      : outcome === 'saved'
        ? `Changes saved for ${label}`
        : 'Changes kept for this session. Download the log before closing.';
  return `${lead} · ${summary}`;
}

export const EPISODE_NOT_FOUND_MESSAGE = 'That episode is no longer in this log.';
export const DELETE_EPISODE_REFUSED =
  'This browser could not save the change. No episode was deleted.';
export const EPISODE_DELETED_MESSAGE = 'Episode deleted.';
