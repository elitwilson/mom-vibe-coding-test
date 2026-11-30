export type Route =
  { name: 'home' } | { name: 'student'; studentId: string } | { name: 'skills'; studentId: string };

const STUDENT_HASH = /^#\/students\/([^/]+)(\/skills)?$/;

/** Hash including '#', e.g. '#/students/abc'. '' and '#/' → home; unknown or undecodable → null. */
export function parseHash(hash: string): Route | null {
  if (hash === '' || hash === '#' || hash === '#/') return { name: 'home' };
  const match = STUDENT_HASH.exec(hash);
  if (!match) return null;
  try {
    return { name: match[2] ? 'skills' : 'student', studentId: decodeURIComponent(match[1]) };
  } catch {
    return null;
  }
}

/** '#/' for home; '#/students/' + encodeURIComponent(id) for a student, with '/skills' appended for skills. */
export function hrefFor(route: Route): string {
  if (route.name === 'home') return '#/';
  const base = `#/students/${encodeURIComponent(route.studentId)}`;
  return route.name === 'skills' ? `${base}/skills` : base;
}
