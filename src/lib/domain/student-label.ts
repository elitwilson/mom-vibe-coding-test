import type { Student } from './model';

export const MAX_LABEL_LENGTH = 24;

export type LabelCheck =
  { ok: true; label: string } | { ok: false; reason: 'empty' | 'too-long' | 'in-use' };

/**
 * Trims, then refuses empty, longer than MAX_LABEL_LENGTH (UTF-16 units, matching the
 * input's maxlength), or equal ignoring case (toLowerCase, as StudentLog does) to a
 * student's label other than exceptId's.
 */
export function checkStudentLabel(
  input: string,
  students: readonly Pick<Student, 'id' | 'label'>[],
  options: { exceptId?: string } = {},
): LabelCheck {
  const label = input.trim();
  if (label === '') return { ok: false, reason: 'empty' };
  if (label.length > MAX_LABEL_LENGTH) return { ok: false, reason: 'too-long' };
  const wanted = label.toLowerCase();
  if (students.some((s) => s.id !== options.exceptId && s.label.toLowerCase() === wanted))
    return { ok: false, reason: 'in-use' };
  return { ok: true, label };
}
