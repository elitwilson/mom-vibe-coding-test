import { describe, it, expect } from 'vitest';
import {
  DELETE_STUDENT_REFUSED,
  deleteStudentBody,
  deleteStudentConfirmText,
  deleteStudentTitle,
  savedEntriesText,
  studentDeletedMessage,
} from './delete-student-messages';

describe('delete student wording', () => {
  it.each([
    [0, '0 saved entries'],
    [1, '1 saved entry'],
    [3, '3 saved entries'],
  ])('counts %i entries as "%s"', (count, text) => {
    expect(savedEntriesText(count)).toBe(text);
  });

  it('suggests downloading a copy first when the student has entries', () => {
    expect(deleteStudentBody('Student A', 3)).toBe(
      'This permanently removes Student A and 3 saved entries from Safe Hands Log. To keep a copy, click Download log for Excel first. Any copies you already downloaded will stay on your device.',
    );
  });

  it('omits the download suggestion when the student has no entries', () => {
    expect(deleteStudentBody('Student A', 0)).toBe(
      'This permanently removes Student A and 0 saved entries from Safe Hands Log. Any copies you already downloaded will stay on your device.',
    );
  });

  it('names the student in the title, confirm button and deleted message', () => {
    expect(deleteStudentTitle('Student A')).toBe('Delete Student A?');
    expect(deleteStudentConfirmText('Student A')).toBe('Delete Student A');
    expect(studentDeletedMessage('Student A')).toBe('Student A was deleted.');
  });

  it('says nothing was deleted when the save is refused', () => {
    expect(DELETE_STUDENT_REFUSED).toBe(
      'This browser could not save the change. No student was deleted.',
    );
  });
});
