import { describe, it, expect } from 'vitest';
import { parseHash, hrefFor } from './routes';

describe('parseHash', () => {
  it('treats an empty hash and #/ as the home route', () => {
    expect(parseHash('')).toEqual({ name: 'home' });
    expect(parseHash('#/')).toEqual({ name: 'home' });
  });

  it('decodes a URI-encoded student id', () => {
    expect(parseHash('#/students/a%2Fb')).toEqual({ name: 'student', studentId: 'a/b' });
  });

  it('decodes a URI-encoded student id on the skills route', () => {
    expect(parseHash('#/students/a%2Fb/skills')).toEqual({ name: 'skills', studentId: 'a/b' });
  });

  it('decodes a URI-encoded student id on the record route', () => {
    expect(parseHash('#/students/a%2Fb/record')).toEqual({ name: 'record', studentId: 'a/b' });
  });

  it('decodes a URI-encoded student id on the staff sheet route', () => {
    expect(parseHash('#/students/a%2Fb/staff-sheet')).toEqual({
      name: 'staff-sheet',
      studentId: 'a/b',
    });
  });

  it('decodes a URI-encoded student id on the report route', () => {
    expect(parseHash('#/students/a%2Fb/report')).toEqual({ name: 'report', studentId: 'a/b' });
  });

  it('decodes URI-encoded student and episode ids on the episode route', () => {
    expect(parseHash('#/students/a%2Fb/episodes/e%2F1')).toEqual({
      name: 'episode',
      studentId: 'a/b',
      episodeId: 'e/1',
    });
  });

  it('returns null for an episode route missing, with an empty, or with an extra episode segment', () => {
    expect(parseHash('#/students/a/episodes')).toBeNull();
    expect(parseHash('#/students/a/episodes/')).toBeNull();
    expect(parseHash('#/students/a/episodes/e/x')).toBeNull();
    expect(parseHash('#/students/a/episodes/%E0%A4%A')).toBeNull();
  });

  it('returns null for unknown paths, a missing student id, and undecodable ids', () => {
    expect(parseHash('#/nope')).toBeNull();
    expect(parseHash('#/students/')).toBeNull();
    expect(parseHash('#/students/%E0%A4%A')).toBeNull();
    expect(parseHash('#/students/x/other')).toBeNull();
    expect(parseHash('#/students//skills')).toBeNull();
    expect(parseHash('#/students//record')).toBeNull();
    expect(parseHash('#/students/x/record/extra')).toBeNull();
    expect(parseHash('#/students//staff-sheet')).toBeNull();
    expect(parseHash('#/students/x/staff-sheet/extra')).toBeNull();
    expect(parseHash('#/students/%E0%A4%A/skills')).toBeNull();
  });

  it('parses #/sample-report as the sample-report route', () => {
    expect(parseHash('#/sample-report')).toEqual({ name: 'sample-report' });
  });

  it('rejects a path under #/sample-report', () => {
    expect(parseHash('#/sample-report/x')).toBeNull();
  });
});

describe('hrefFor', () => {
  it('writes #/ for home and an encoded id for a student', () => {
    expect(hrefFor({ name: 'home' })).toBe('#/');
    expect(hrefFor({ name: 'student', studentId: 'a/b' })).toBe('#/students/a%2Fb');
  });

  it('writes the skills address with an encoded id', () => {
    expect(hrefFor({ name: 'skills', studentId: 'a/b' })).toBe('#/students/a%2Fb/skills');
  });

  it('writes the record address with an encoded id', () => {
    expect(hrefFor({ name: 'record', studentId: 'a/b' })).toBe('#/students/a%2Fb/record');
  });

  it('writes the staff sheet address with an encoded id', () => {
    expect(hrefFor({ name: 'staff-sheet', studentId: 'a/b' })).toBe('#/students/a%2Fb/staff-sheet');
  });

  it('writes the report address with an encoded id', () => {
    expect(hrefFor({ name: 'report', studentId: 'a/b' })).toBe('#/students/a%2Fb/report');
  });

  it('writes the episode address with both ids encoded', () => {
    expect(hrefFor({ name: 'episode', studentId: 'a/b', episodeId: 'e/1' })).toBe(
      '#/students/a%2Fb/episodes/e%2F1',
    );
  });

  it('round-trips the episode route through parseHash', () => {
    const route = { name: 'episode', studentId: 'x y/é', episodeId: 'e 1/é' } as const;
    expect(parseHash(hrefFor(route))).toEqual(route);
  });

  it('round-trips the record route through parseHash', () => {
    const route = { name: 'record', studentId: 'x y/é' } as const;
    expect(parseHash(hrefFor(route))).toEqual(route);
  });

  it('round-trips the skills route through parseHash', () => {
    const route = { name: 'skills', studentId: 'x y/é' } as const;
    expect(parseHash(hrefFor(route))).toEqual(route);
  });

  it('round-trips the staff sheet route through parseHash', () => {
    const route = { name: 'staff-sheet', studentId: 'x y/é' } as const;
    expect(parseHash(hrefFor(route))).toEqual(route);
  });

  it('round-trips through parseHash', () => {
    const route = { name: 'student', studentId: 'x y/é' } as const;
    expect(parseHash(hrefFor(route))).toEqual(route);
  });

  it('builds #/sample-report for the sample-report route', () => {
    expect(hrefFor({ name: 'sample-report' })).toBe('#/sample-report');
  });
});
