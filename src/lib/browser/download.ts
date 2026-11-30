import { exportStudentCsv, studentCsvFilename } from '../domain/csv';
import type { Student } from '../domain/model';

/** Downloads exportStudentCsv(student) as studentCsvFilename(student.label, now). Returns the filename. */
export function downloadStudentLog(student: Student, now: Date = new Date()): string {
  const filename = studentCsvFilename(student.label, now);
  const blob = new Blob([exportStudentCsv(student)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return filename;
}

export function savedAsMessage(filename: string): string {
  return `Saved as ${filename}. Your browser usually puts downloads in your Downloads folder.`;
}
