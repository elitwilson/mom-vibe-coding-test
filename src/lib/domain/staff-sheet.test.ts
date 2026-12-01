import { describe, expect, it } from 'vitest';
import { DEFAULT_EPISODE_DESCRIPTION } from './model';
import {
  MAX_EPISODE_DESCRIPTION_LENGTH,
  MAX_SHEET_SETTING_LENGTH,
  episodeDescriptionOrDefault,
} from './staff-sheet';

describe('episodeDescriptionOrDefault', () => {
  it('returns the text trimmed of surrounding whitespace', () => {
    expect(episodeDescriptionOrDefault('  New text  ')).toBe('New text');
  });

  it('keeps interior line breaks', () => {
    expect(episodeDescriptionOrDefault('\n one\n\ntwo \n')).toBe('one\n\ntwo');
  });

  it('returns the default description for empty text', () => {
    expect(episodeDescriptionOrDefault('')).toBe(DEFAULT_EPISODE_DESCRIPTION);
  });

  it('returns the default description for whitespace-only text', () => {
    expect(episodeDescriptionOrDefault(' \n\t  ')).toBe(DEFAULT_EPISODE_DESCRIPTION);
  });
});

describe('staff sheet field limits', () => {
  it('allows 650 characters of description and 60 of setting', () => {
    expect(MAX_EPISODE_DESCRIPTION_LENGTH).toBe(650);
    expect(MAX_SHEET_SETTING_LENGTH).toBe(60);
  });
});
