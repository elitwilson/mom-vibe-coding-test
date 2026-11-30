import { describe, expect, it } from 'vitest';
import { MAX_LABEL_LENGTH, checkStudentLabel } from './student-label';

const existing = [{ id: '1', label: 'Student A' }];

describe('checkStudentLabel', () => {
  it('accepts a label and returns it trimmed', () => {
    expect(checkStudentLabel('  Student B  ', [])).toEqual({ ok: true, label: 'Student B' });
  });

  it('refuses a label that is empty after trimming', () => {
    expect(checkStudentLabel('   ', [])).toEqual({ ok: false, reason: 'empty' });
  });

  it('accepts a label of the maximum length and refuses one character more', () => {
    expect(MAX_LABEL_LENGTH).toBe(24);
    expect(checkStudentLabel('x'.repeat(24), []).ok).toBe(true);
    expect(checkStudentLabel('x'.repeat(25), [])).toEqual({ ok: false, reason: 'too-long' });
  });

  it('measures length after trimming', () => {
    expect(checkStudentLabel(` ${'x'.repeat(24)} `, []).ok).toBe(true);
  });

  it('refuses a label equal to an existing label ignoring case', () => {
    expect(checkStudentLabel('student a', existing)).toEqual({ ok: false, reason: 'in-use' });
    expect(checkStudentLabel(' STUDENT A ', existing)).toEqual({ ok: false, reason: 'in-use' });
  });

  it('allows the label of the student named in exceptId', () => {
    expect(checkStudentLabel('student a', existing, { exceptId: '1' })).toEqual({
      ok: true,
      label: 'student a',
    });
  });

  it('still refuses a label held by a different student when exceptId names another', () => {
    expect(checkStudentLabel('student a', existing, { exceptId: '2' })).toEqual({
      ok: false,
      reason: 'in-use',
    });
  });
});
