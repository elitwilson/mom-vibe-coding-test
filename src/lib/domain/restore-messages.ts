import { IMPORT_MESSAGES } from './csv';
import type { RestoreResult } from './restore';

export const RESTORE_CHOOSE_DIFFERENT_LABEL = 'Enter a different student label.';
export const RESTORE_UNREADABLE_FILE = IMPORT_MESSAGES.notALog;

/**
 * kind: what was applied ('new' adds, 'replace' replaces).
 * label: the label the restored student now has. existingLabel: the stored student's label before a replace.
 */
export function restoreResultMessage(
  result: RestoreResult,
  context: { kind: 'new' | 'replace'; label: string; existingLabel?: string },
): string {
  const { kind, label, existingLabel } = context;
  if (result.outcome === 'saved')
    return kind === 'new' ? `${label} added.` : `${label} restored from the downloaded file.`;
  if (result.outcome === 'kept-for-session')
    return kind === 'new'
      ? `${label} added for this session.`
      : `${label} restored for this session.`;
  if (result.reason === 'save-failed')
    return `This browser could not save the change. ${existingLabel ?? label} was not changed.`;
  return 'Nothing was restored. Try again.';
}
