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

function sameRoute(a: Route, b: Route): boolean {
  return hrefFor(a) === hrefFor(b);
}

export function createRouter(win: RouterWindow = globalThis.window): Router {
  const guards = new Set<LeaveGuard>();
  const listeners = new Set<(route: Route) => void>();
  let current: Route = parseHash(win.location.hash) ?? HOME;
  let deciding = false;

  const rewrite = (route: Route) => win.history.replaceState(null, '', hrefFor(route));
  const notify = () => listeners.forEach((listener) => listener(current));

  // Starting hash: '' and unknown hashes become '#/' without a history entry.
  if (win.location.hash !== hrefFor(current)) rewrite(current);

  async function allowed(to: Route): Promise<boolean> {
    const results = await Promise.all([...guards].map((guard) => guard(to)));
    return results.every((result) => result === true);
  }

  async function onHashChange() {
    const target = parseHash(win.location.hash);
    if (target && sameRoute(target, current)) return;
    if (deciding) {
      rewrite(current);
      return;
    }
    const to = target ?? HOME;
    if (guards.size === 0) {
      if (!target) rewrite(to);
      current = to;
      notify();
      return;
    }
    // Show where the user still is while guards decide; replaceState fires no hashchange.
    rewrite(current);
    deciding = true;
    let ok = false;
    try {
      ok = await allowed(to);
    } finally {
      deciding = false;
    }
    if (ok) {
      rewrite(to);
      current = to;
      notify();
    }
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
      if (deciding) return false;
      if (guards.size > 0) {
        deciding = true;
        let ok = false;
        try {
          ok = await allowed(to);
        } finally {
          deciding = false;
        }
        if (!ok) return false;
      }
      if (sameRoute(to, current)) return true;
      current = to;
      win.location.hash = hrefFor(to);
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
