export type Route = { name: 'home' } | { name: 'student'; studentId: string };

const STUDENT_HASH = /^#\/students\/([^/]+)$/;

/** Hash including '#', e.g. '#/students/abc'. '' and '#/' → home; unknown or undecodable → null. */
export function parseHash(hash: string): Route | null {
  if (hash === '' || hash === '#' || hash === '#/') return { name: 'home' };
  const match = STUDENT_HASH.exec(hash);
  if (!match) return null;
  try {
    return { name: 'student', studentId: decodeURIComponent(match[1]) };
  } catch {
    return null;
  }
}

/** '#/' for home; '#/students/' + encodeURIComponent(id) for a student. */
export function hrefFor(route: Route): string {
  return route.name === 'home' ? '#/' : `#/students/${encodeURIComponent(route.studentId)}`;
}
