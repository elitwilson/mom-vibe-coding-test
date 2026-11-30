export function deleteStudentTitle(label: string): string {
  return `Delete ${label}?`;
}

export function savedEntriesText(count: number): string {
  return count === 1 ? '1 saved entry' : `${count} saved entries`;
}

export function deleteStudentBody(label: string, entryCount: number): string {
  const removes = `This permanently removes ${label} and ${savedEntriesText(entryCount)} from Safe Hands Log.`;
  const keep = entryCount > 0 ? ' To keep a copy, click Download log for Excel first.' : '';
  return `${removes}${keep} Any copies you already downloaded will stay on your device.`;
}

export function deleteStudentConfirmText(label: string): string {
  return `Delete ${label}`;
}

export const DELETE_STUDENT_REFUSED =
  'This browser could not save the change. No student was deleted.';

export function studentDeletedMessage(label: string): string {
  return `${label} was deleted.`;
}
