import { DEFAULT_EPISODE_DESCRIPTION } from './model';

export const MAX_EPISODE_DESCRIPTION_LENGTH = 650;
export const MAX_SHEET_SETTING_LENGTH = 60;

/** The trimmed text, or the default description when nothing is left. Used for saving and printing. */
export function episodeDescriptionOrDefault(text: string): string {
  return text.trim() || DEFAULT_EPISODE_DESCRIPTION;
}
