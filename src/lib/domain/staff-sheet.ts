import { DEFAULT_EPISODE_DESCRIPTION } from './model';

export const MAX_EPISODE_DESCRIPTION_LENGTH = 650;
export const MAX_SHEET_SETTING_LENGTH = 60;

/** The trimmed text, or the default description when nothing is left. Used for saving and printing. */
export function episodeDescriptionOrDefault(text: string): string {
  return text.trim() || DEFAULT_EPISODE_DESCRIPTION;
}

/** `${label}  |  Date ____________` plus `  |  Setting or activity ${setting.trim()}` when that is non-empty. */
export function staffSheetHeaderLine(label: string, setting: string): string {
  const base = `${label}  |  Date ____________`;
  const trimmed = setting.trim();
  return trimmed ? `${base}  |  Setting or activity ${trimmed}` : base;
}
