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

  it('returns null for unknown paths, a missing student id, and undecodable ids', () => {
    expect(parseHash('#/nope')).toBeNull();
    expect(parseHash('#/students/')).toBeNull();
    expect(parseHash('#/students/%E0%A4%A')).toBeNull();
    expect(parseHash('#/students/x/other')).toBeNull();
    expect(parseHash('#/students//skills')).toBeNull();
    expect(parseHash('#/students//record')).toBeNull();
    expect(parseHash('#/students/x/record/extra')).toBeNull();
    expect(parseHash('#/students/%E0%A4%A/skills')).toBeNull();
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

  it('round-trips the record route through parseHash', () => {
    const route = { name: 'record', studentId: 'x y/é' } as const;
    expect(parseHash(hrefFor(route))).toEqual(route);
  });

  it('round-trips the skills route through parseHash', () => {
    const route = { name: 'skills', studentId: 'x y/é' } as const;
    expect(parseHash(hrefFor(route))).toEqual(route);
  });

  it('round-trips through parseHash', () => {
    const route = { name: 'student', studentId: 'x y/é' } as const;
    expect(parseHash(hrefFor(route))).toEqual(route);
  });
});
