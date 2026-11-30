import type { Student } from './model';
import type { CommitResult, StudentLog } from './student-log';

export type RestoreOutcome =
  | { kind: 'replace'; existing: Student }
  | { kind: 'label-conflict'; clashesWith: Student; idMatch: Student | null }
  | { kind: 'new' };

export type RestoreResult = CommitResult | { outcome: 'refused'; reason: 'label-empty' };

/** Same case-insensitive label rule StudentLog applies. */
export function decideRestore(imported: Student, stored: readonly Student[]): RestoreOutcome {
  const idMatch = stored.find((s) => s.id === imported.id);
  const wanted = imported.label.toLowerCase();
  const clash = stored.find((s) => s.id !== imported.id && s.label.toLowerCase() === wanted);
  if (clash) return { kind: 'label-conflict', clashesWith: clash, idMatch: idMatch ?? null };
  if (idMatch) return { kind: 'replace', existing: idMatch };
  return { kind: 'new' };
}

/**
 * Carries out a restore the caller has already decided (and, for a replace, confirmed).
 * With `label`, restores under that trimmed label. Replaces when the id matches a
 * stored student, otherwise adds. A clashing label is refused by the log itself.
 */
export function applyRestore(
  log: StudentLog,
  imported: Student,
  options: { label?: string } = {},
): RestoreResult {
  let student = imported;
  if (options.label !== undefined) {
    const label = options.label.trim();
    if (!label) return { outcome: 'refused', reason: 'label-empty' };
    student = { ...imported, label };
  }
  return log.students.some((s) => s.id === student.id)
    ? log.replaceStudent(student)
    : log.addStudent(student);
}
