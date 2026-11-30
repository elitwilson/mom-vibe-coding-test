import type { Episode } from './model';

/** New array; newest localDateTime first; ties: later array position (entered later) first. */
export function sortEpisodesNewestFirst(episodes: readonly Episode[]): Episode[] {
  // 'YYYY-MM-DDTHH:MM' sorts chronologically as text.
  return episodes
    .map((episode, index) => ({ episode, index }))
    .sort((a, b) =>
      a.episode.localDateTime === b.episode.localDateTime
        ? b.index - a.index
        : a.episode.localDateTime < b.episode.localDateTime
          ? 1
          : -1,
    )
    .map(({ episode }) => episode);
}
