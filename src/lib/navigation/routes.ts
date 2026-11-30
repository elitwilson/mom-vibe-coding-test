export type Route =
  | { name: 'home' }
  | { name: 'student'; studentId: string }
  | { name: 'skills'; studentId: string }
  | { name: 'record'; studentId: string };

type StudentSubRoute = 'skills' | 'record';

const STUDENT_HASH = /^#\/students\/([^/]+)(?:\/(skills|record))?$/;
const SUB_ROUTE_SUFFIX: Record<StudentSubRoute, string> = { skills: '/skills', record: '/record' };

/** Hash including '#', e.g. '#/students/abc'. '' and '#/' → home; unknown or undecodable → null. */
export function parseHash(hash: string): Route | null {
  if (hash === '' || hash === '#' || hash === '#/') return { name: 'home' };
  const match = STUDENT_HASH.exec(hash);
  if (!match) return null;
  try {
    const studentId = decodeURIComponent(match[1]);
    const sub = match[2] as StudentSubRoute | undefined;
    return sub ? { name: sub, studentId } : { name: 'student', studentId };
  } catch {
    return null;
  }
}

/** '#/' for home; '#/students/' + encodeURIComponent(id) for a student, with '/skills' or '/record' appended for those screens. */
export function hrefFor(route: Route): string {
  if (route.name === 'home') return '#/';
  const base = `#/students/${encodeURIComponent(route.studentId)}`;
  return route.name === 'student' ? base : `${base}${SUB_ROUTE_SUFFIX[route.name]}`;
}
