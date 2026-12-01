export type Route =
  | { name: 'home' }
  | { name: 'sample-report' }
  | { name: 'student'; studentId: string }
  | { name: 'skills'; studentId: string }
  | { name: 'record'; studentId: string }
  | { name: 'staff-sheet'; studentId: string }
  | { name: 'report'; studentId: string }
  | { name: 'episode'; studentId: string; episodeId: string };

type StudentSubRoute = 'skills' | 'record' | 'staff-sheet' | 'report';

const STUDENT_HASH =
  /^#\/students\/([^/]+)(?:\/(skills|record|staff-sheet|report)|\/episodes\/([^/]+))?$/;
const SUB_ROUTE_SUFFIX: Record<StudentSubRoute, string> = {
  skills: '/skills',
  record: '/record',
  'staff-sheet': '/staff-sheet',
  report: '/report',
};

/** Hash including '#', e.g. '#/students/abc'. '' and '#/' → home; unknown or undecodable → null. */
export function parseHash(hash: string): Route | null {
  if (hash === '' || hash === '#' || hash === '#/') return { name: 'home' };
  if (hash === '#/sample-report') return { name: 'sample-report' };
  const match = STUDENT_HASH.exec(hash);
  if (!match) return null;
  try {
    const studentId = decodeURIComponent(match[1]);
    if (match[3] !== undefined) {
      return { name: 'episode', studentId, episodeId: decodeURIComponent(match[3]) };
    }
    const sub = match[2] as StudentSubRoute | undefined;
    return sub ? { name: sub, studentId } : { name: 'student', studentId };
  } catch {
    return null;
  }
}

/** '#/' for home; '#/sample-report' for the sample report; '#/students/' + encodeURIComponent(id) for a student, with '/skills', '/record', '/staff-sheet', '/report' or '/episodes/<id>' appended for those screens. */
export function hrefFor(route: Route): string {
  if (route.name === 'home') return '#/';
  if (route.name === 'sample-report') return '#/sample-report';
  const base = `#/students/${encodeURIComponent(route.studentId)}`;
  if (route.name === 'episode') return `${base}/episodes/${encodeURIComponent(route.episodeId)}`;
  return route.name === 'student' ? base : `${base}${SUB_ROUTE_SUFFIX[route.name]}`;
}
