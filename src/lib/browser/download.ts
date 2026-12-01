import { exportStudentCsv, studentCsvFilename } from '../domain/csv';
import type { Student } from '../domain/model';

/** Downloads `content` through a temporary link. Nothing is sent anywhere. */
export function downloadFile(content: string, type: string, filename: string): void {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Downloads exportStudentCsv(student) as studentCsvFilename(student.label, now). Returns the filename. */
export function downloadStudentLog(student: Student, now: Date = new Date()): string {
  const filename = studentCsvFilename(student.label, now);
  downloadFile(exportStudentCsv(student), 'text/csv;charset=utf-8', filename);
  return filename;
}

export const DOWNLOAD_CONTENTS_NOTE =
  "The download includes recorded episodes, the teaching skills you've saved for this student, and the episode description from their staff recording sheet.";

export function savedAsMessage(filename: string): string {
  return `Saved as ${filename}. Your browser usually puts downloads in your Downloads folder.`;
}
