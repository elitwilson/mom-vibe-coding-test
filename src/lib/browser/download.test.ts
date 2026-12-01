// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { downloadFile, downloadStudentLog, savedAsMessage } from './download';
import { exportStudentCsv } from '../domain/csv';
import type { Student } from '../domain/model';

const student: Student = {
  id: 's1',
  label: 'Student A',
  skills: ['Use words'],
  episodeDescription: 'd',
  episodes: [],
};

describe('downloadStudentLog', () => {
  let createObjectURL: ReturnType<typeof vi.fn>;
  let revokeObjectURL: ReturnType<typeof vi.fn>;
  let clicked: HTMLAnchorElement[];

  beforeEach(() => {
    vi.useFakeTimers();
    createObjectURL = vi.fn(() => 'blob:fake');
    revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = revokeObjectURL as unknown as typeof URL.revokeObjectURL;
    clicked = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this);
      expect(document.body.contains(this)).toBe(true);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('returns the dated filename for the student label', () => {
    expect(downloadStudentLog(student, new Date(2026, 10, 30))).toBe(
      'Safe-Hands-Log-Student-A-2026-11-30.csv',
    );
  });

  it('clicks a download link carrying the filename and the object URL', () => {
    downloadStudentLog(student, new Date(2026, 10, 30));
    expect(clicked).toHaveLength(1);
    expect(clicked[0].download).toBe('Safe-Hands-Log-Student-A-2026-11-30.csv');
    expect(clicked[0].getAttribute('href')).toBe('blob:fake');
  });

  it('downloads the student CSV as a utf-8 text/csv blob', async () => {
    downloadStudentLog(student, new Date(2026, 10, 30));
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob.type).toBe('text/csv;charset=utf-8');
    // blob.text() would strip the leading BOM, so decode the bytes keeping it.
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)).toBe(
      exportStudentCsv(student),
    );
  });

  it('removes the link at once and revokes the object URL only after a delay', () => {
    downloadStudentLog(student, new Date(2026, 10, 30));
    expect(document.body.contains(clicked[0])).toBe(false);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30_000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake');
  });
});

describe('downloadFile', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:fake') as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn() as unknown as typeof URL.revokeObjectURL;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('downloads the given text with the given media type under the given filename', async () => {
    const clicked: HTMLAnchorElement[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this);
    });
    downloadFile('<p>hi</p>', 'text/html;charset=utf-8', 'x.html');
    expect(clicked).toHaveLength(1);
    expect(clicked[0].download).toBe('x.html');
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob;
    expect(blob.type).toBe('text/html;charset=utf-8');
    expect(await blob.text()).toBe('<p>hi</p>');
  });
});

describe('savedAsMessage', () => {
  it('names the file and where browsers usually put downloads', () => {
    expect(savedAsMessage('Safe-Hands-Log-Student-A-2026-11-30.csv')).toBe(
      'Saved as Safe-Hands-Log-Student-A-2026-11-30.csv. Your browser usually puts downloads in your Downloads folder.',
    );
  });
});
