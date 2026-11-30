import { describe, it, expect } from 'vitest';
import {
  RESTORE_CHOOSE_DIFFERENT_LABEL,
  RESTORE_UNREADABLE_FILE,
  restoreResultMessage,
} from './restore-messages';
import { IMPORT_MESSAGES } from './csv';

describe('restoreResultMessage', () => {
  it('says a new student was added when it saved', () => {
    expect(restoreResultMessage({ outcome: 'saved' }, { kind: 'new', label: 'Student A' })).toBe(
      'Student A added.',
    );
  });

  it('says a new student was added for this session when it was only kept in memory', () => {
    expect(
      restoreResultMessage({ outcome: 'kept-for-session' }, { kind: 'new', label: 'Student A' }),
    ).toBe('Student A added for this session.');
  });

  it('says the student was restored from the downloaded file when a replace saved', () => {
    expect(
      restoreResultMessage(
        { outcome: 'saved' },
        { kind: 'replace', label: 'Student A', existingLabel: 'Student A' },
      ),
    ).toBe('Student A restored from the downloaded file.');
  });

  it('says the student was restored for this session when a replace was only kept in memory', () => {
    expect(
      restoreResultMessage(
        { outcome: 'kept-for-session' },
        { kind: 'replace', label: 'Student A' },
      ),
    ).toBe('Student A restored for this session.');
  });

  it('names the existing student as unchanged when a replace could not be saved', () => {
    expect(
      restoreResultMessage(
        { outcome: 'refused', reason: 'save-failed' },
        { kind: 'replace', label: 'B', existingLabel: 'Student A' },
      ),
    ).toBe('This browser could not save the change. Student A was not changed.');
  });

  it('falls back to the label when a failed save has no existing label', () => {
    expect(
      restoreResultMessage(
        { outcome: 'refused', reason: 'save-failed' },
        { kind: 'new', label: 'B' },
      ),
    ).toBe('This browser could not save the change. B was not changed.');
  });

  it.each(['label-in-use', 'id-in-use', 'student-not-found', 'label-empty'] as const)(
    'asks the teacher to try again when the restore was refused for %s',
    (reason) => {
      expect(
        restoreResultMessage({ outcome: 'refused', reason }, { kind: 'new', label: 'B' }),
      ).toBe('Nothing was restored. Try again.');
    },
  );

  it('exposes the label prompt and the unreadable-file wording', () => {
    expect(RESTORE_CHOOSE_DIFFERENT_LABEL).toBe('Enter a different student label.');
    expect(RESTORE_UNREADABLE_FILE).toBe(IMPORT_MESSAGES.notALog);
  });
});
