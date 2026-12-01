import { hrefFor, parseHash, type Route } from './routes';

export type LeaveGuard = (to: Route) => boolean | Promise<boolean>;
export type RouterWindow = Pick<
  Window,
  'location' | 'history' | 'addEventListener' | 'removeEventListener'
>;

export interface Router {
  readonly current: Route;
  /** Calls listener immediately with the current route, then after every route change. */
  subscribe(listener: (route: Route) => void): () => void;
  /** Consults guards; on allow pushes a history entry and resolves true; on refuse resolves false and changes nothing. */
  navigate(to: Route): Promise<boolean>;
  /** Redirect: replaces the current history entry, no guard check. */
  replace(to: Route): void;
  /** Returns an unregister function. */
  registerLeaveGuard(guard: LeaveGuard): () => void;
  destroy(): void;
}

const HOME: Route = { name: 'home' };

// History entries the router has seen carry { idx } so a refused Back/Forward can be undone by traversal.
function readIdx(state: unknown): number | null {
  if (typeof state !== 'object' || state === null || !('idx' in state)) return null;
  return typeof state.idx === 'number' && Number.isFinite(state.idx) ? state.idx : null;
}

function sameRoute(a: Route, b: Route): boolean {
  return hrefFor(a) === hrefFor(b);
}

export function createRouter(win: RouterWindow = globalThis.window): Router {
  const guards = new Set<LeaveGuard>();
  const listeners = new Set<(route: Route) => void>();
  let current: Route = parseHash(win.location.hash) ?? HOME;
  let deciding = false;
  // A reload keeps the stamped index; any other first sight of the page is entry 0.
  let currentIdx = readIdx(win.history.state) ?? 0;

  const rewrite = (route: Route) =>
    win.history.replaceState({ idx: currentIdx }, '', hrefFor(route));
  const notify = () => listeners.forEach((listener) => listener(current));

  // Starting hash: '' and unknown hashes become '#/' without a history entry.
  rewrite(current);

  // Marks a decision as pending so overlapping navigation is refused until guards answer.
  async function allowed(to: Route): Promise<boolean> {
    deciding = true;
    try {
      const results = await Promise.all([...guards].map((guard) => guard(to)));
      return results.every((result) => result === true);
    } finally {
      deciding = false;
    }
  }

  // A refused Back/Forward is undone by traversing back to the entry the user came from, never by
  // rewriting an entry: a rewrite leaves a duplicate (dead) entry, so the next Back appears to do nothing.
  // history.go is asynchronous, so the trip is tracked until its hashchange lands.
  interface Trip {
    to: Route;
    idx: number;
    delta: number;
    returnsPending: number;
    undone: Set<number>;
    verdict: boolean | null;
    forwarding: boolean;
  }
  let trip: Trip | null = null;

  function afterReturn(t: Trip) {
    if (t.returnsPending > 0 || t.verdict === null) return;
    if (!t.verdict) {
      trip = null;
      return;
    }
    t.forwarding = true;
    win.history.go(t.delta);
  }

  async function onHashChange() {
    const target = parseHash(win.location.hash);
    // An entry the router did not push (link click, typed hash) is stamped as the next one.
    let arrivalIdx = readIdx(win.history.state);
    if (arrivalIdx === null) {
      arrivalIdx = currentIdx + 1;
      win.history.replaceState({ idx: arrivalIdx }, '', win.location.hash);
    }

    const active = trip;
    if (active) {
      if (active.forwarding) {
        if (arrivalIdx !== active.idx) return;
        currentIdx = arrivalIdx;
        current = active.to;
        trip = null;
        if (!target) rewrite(current);
        notify();
        return;
      }
      if (arrivalIdx === currentIdx) {
        active.returnsPending -= 1;
        active.undone.clear();
      } else {
        // A move already being undone can be reported more than once before the return lands.
        if (active.undone.has(arrivalIdx)) return;
        // The user moved again while the dialog was open: undo that move too.
        active.undone.add(arrivalIdx);
        active.returnsPending += 1;
        win.history.go(currentIdx - arrivalIdx);
        return;
      }
      afterReturn(active);
      return;
    }

    if (target && sameRoute(target, current)) {
      currentIdx = arrivalIdx;
      return;
    }
    const to = target ?? HOME;
    const delta = arrivalIdx - currentIdx;
    if (guards.size === 0 || delta === 0) {
      currentIdx = arrivalIdx;
      if (!target) rewrite(to);
      current = to;
      notify();
      return;
    }
    // Return at once so the address shows where the user still is while guards decide.
    const started: Trip = {
      to,
      idx: arrivalIdx,
      delta,
      returnsPending: 1,
      undone: new Set([arrivalIdx]),
      verdict: null,
      forwarding: false,
    };
    trip = started;
    win.history.go(-delta);
    started.verdict = await allowed(to);
    afterReturn(started);
  }

  win.addEventListener('hashchange', onHashChange);

  return {
    get current() {
      return current;
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(current);
      return () => {
        listeners.delete(listener);
      };
    },
    async navigate(to) {
      if (deciding || trip) return false;
      if (guards.size > 0) {
        if (!(await allowed(to))) return false;
      }
      if (sameRoute(to, current)) return true;
      currentIdx += 1;
      win.history.pushState({ idx: currentIdx }, '', hrefFor(to));
      current = to;
      notify();
      return true;
    },
    replace(to) {
      rewrite(to);
      current = to;
      notify();
    },
    registerLeaveGuard(guard) {
      guards.add(guard);
      return () => {
        guards.delete(guard);
      };
    },
    destroy() {
      win.removeEventListener('hashchange', onHashChange);
      listeners.clear();
      guards.clear();
    },
  };
}
