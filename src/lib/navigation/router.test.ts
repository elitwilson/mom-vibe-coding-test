// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createRouter, type Router } from './router';
import type { Route } from './routes';

const student = (studentId: string): Route => ({ name: 'student', studentId });

let router: Router | undefined;

function start(hash: string): Router {
  window.location.hash = hash;
  router = createRouter(window);
  return router;
}

function hashchange(): Promise<void> {
  return new Promise((resolve) =>
    window.addEventListener('hashchange', () => resolve(), { once: true }),
  );
}

async function userGoesTo(hash: string): Promise<void> {
  const changed = hashchange();
  window.location.hash = hash;
  await changed;
  // let the router's own hashchange handler and any guard promises settle
  await new Promise((r) => setTimeout(r, 0));
}

afterEach(() => {
  router?.destroy();
  router = undefined;
  window.location.hash = '#/';
});

describe('createRouter starting route', () => {
  it('rewrites an unknown starting hash to #/ without adding a history entry', () => {
    window.location.hash = '#/nope';
    const before = window.history.length;
    router = createRouter(window);
    expect(router.current).toEqual({ name: 'home' });
    expect(window.location.hash).toBe('#/');
    expect(window.history.length).toBe(before);
  });

  it('starts on the student route named by the hash', () => {
    expect(start('#/students/abc').current).toEqual(student('abc'));
  });
});

describe('subscribe', () => {
  it('calls the listener immediately with the current route and again after a hash change', async () => {
    const r = start('#/');
    const listener = vi.fn();
    r.subscribe(listener);
    expect(listener).toHaveBeenCalledExactlyOnceWith({ name: 'home' });

    await userGoesTo('#/students/abc');
    expect(r.current).toEqual(student('abc'));
    expect(listener).toHaveBeenLastCalledWith(student('abc'));
  });

  it('stops notifying after unsubscribe', async () => {
    const r = start('#/');
    const listener = vi.fn();
    const off = r.subscribe(listener);
    off();
    listener.mockClear();
    await userGoesTo('#/students/abc');
    expect(listener).not.toHaveBeenCalled();
  });

  it('shows home and rewrites the address when the hash changes to an unknown route', async () => {
    const r = start('#/students/abc');
    await userGoesTo('#/nope');
    expect(r.current).toEqual({ name: 'home' });
    expect(window.location.hash).toBe('#/');
  });
});

describe('navigate and replace', () => {
  it('navigate pushes the route onto the address, resolves true and notifies once', async () => {
    const r = start('#/');
    const listener = vi.fn();
    r.subscribe(listener);
    listener.mockClear();

    await expect(r.navigate(student('abc'))).resolves.toBe(true);
    await new Promise((res) => setTimeout(res, 0));

    expect(window.location.hash).toBe('#/students/abc');
    expect(r.current).toEqual(student('abc'));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('replace changes the route and address without adding a history entry', () => {
    const r = start('#/students/abc');
    const before = window.history.length;
    const listener = vi.fn();
    r.subscribe(listener);
    listener.mockClear();

    r.replace({ name: 'home' });

    expect(r.current).toEqual({ name: 'home' });
    expect(window.location.hash).toBe('#/');
    expect(window.history.length).toBe(before);
    expect(listener).toHaveBeenCalledExactlyOnceWith({ name: 'home' });
  });
});

describe('leave guards', () => {
  it('a refusing guard makes navigate resolve false and leaves route and address unchanged', async () => {
    const r = start('#/students/abc');
    r.registerLeaveGuard(() => false);
    await expect(r.navigate({ name: 'home' })).resolves.toBe(false);
    expect(r.current).toEqual(student('abc'));
    expect(window.location.hash).toBe('#/students/abc');
  });

  it('a refusing guard reverts a manual hash change so the address shows the current route', async () => {
    const r = start('#/students/abc');
    r.registerLeaveGuard(() => false);
    await userGoesTo('#/');
    await vi.waitFor(() => expect(window.location.hash).toBe('#/students/abc'));
    expect(r.current).toEqual(student('abc'));
  });

  it.each([
    ['true', () => true],
    ['a promise resolving true', () => Promise.resolve(true)],
  ])('a guard returning %s lets navigate and a manual hash change proceed', async (_n, guard) => {
    const r = start('#/');
    r.registerLeaveGuard(guard);
    await expect(r.navigate(student('abc'))).resolves.toBe(true);
    expect(r.current).toEqual(student('abc'));

    await userGoesTo('#/');
    await vi.waitFor(() => expect(r.current).toEqual({ name: 'home' }));
    expect(window.location.hash).toBe('#/');
  });

  it('passes the target route to the guard', async () => {
    const r = start('#/');
    const guard = vi.fn(() => true);
    r.registerLeaveGuard(guard);
    await r.navigate(student('abc'));
    expect(guard).toHaveBeenCalledWith(student('abc'));
  });

  it('refuses when any one of several guards refuses', async () => {
    const r = start('#/');
    r.registerLeaveGuard(() => true);
    r.registerLeaveGuard(() => Promise.resolve(false));
    await expect(r.navigate(student('abc'))).resolves.toBe(false);
    expect(r.current).toEqual({ name: 'home' });
  });

  it('navigation is unguarded again after the guard is unregistered', async () => {
    const r = start('#/');
    const unregister = r.registerLeaveGuard(() => false);
    await expect(r.navigate(student('abc'))).resolves.toBe(false);
    unregister();
    await expect(r.navigate(student('abc'))).resolves.toBe(true);
    expect(r.current).toEqual(student('abc'));
  });
});

// -1 means the current entry carries no index, so a missing stamp can never equal a real one.
const historyIdx = (): number => (window.history.state as { idx: number } | null)?.idx ?? -1;

function traverse(delta: number): Promise<void> {
  const changed = hashchange();
  window.history.go(delta);
  return changed.then(() => new Promise((r) => setTimeout(r, 0)));
}

describe('history index tracking', () => {
  it('adopts the index already stamped on the starting entry, as after a reload', () => {
    window.history.replaceState({ idx: 7 }, '', '#/students/abc');
    router = createRouter(window);
    expect(historyIdx()).toBe(7);
  });

  it('stamps an unstamped starting entry with an index', () => {
    window.history.replaceState(null, '', '#/students/abc');
    router = createRouter(window);
    expect(historyIdx()).toBe(0);
  });

  it('navigate stamps the new entry with the previous index plus one', async () => {
    const r = start('#/');
    const before = historyIdx();
    expect(before).toBeGreaterThanOrEqual(0);
    await r.navigate(student('abc'));
    expect(historyIdx()).toBe(before + 1);
    expect(window.location.hash).toBe('#/students/abc');
  });

  it('replace keeps the index of the entry it rewrites', () => {
    const r = start('#/students/abc');
    const before = historyIdx();
    expect(before).toBeGreaterThanOrEqual(0);
    r.replace({ name: 'home' });
    expect(historyIdx()).toBe(before);
  });

  it('a refused navigate changes neither the history length nor its state', async () => {
    const r = start('#/students/abc');
    r.registerLeaveGuard(() => false);
    const length = window.history.length;
    const state = window.history.state;
    expect(historyIdx()).toBeGreaterThanOrEqual(0);
    await r.navigate({ name: 'home' });
    expect(window.history.length).toBe(length);
    expect(window.history.state).toEqual(state);
  });

  it('stamps an entry reached by a typed hash with the next index', async () => {
    start('#/');
    const before = historyIdx();
    expect(before).toBeGreaterThanOrEqual(0);
    await userGoesTo('#/students/abc');
    expect(historyIdx()).toBe(before + 1);
  });

  it('Back after navigate returns to the previous route and notifies once', async () => {
    const r = start('#/');
    await r.navigate(student('abc'));
    const listener = vi.fn();
    r.subscribe(listener);
    listener.mockClear();

    await traverse(-1);

    expect(r.current).toEqual({ name: 'home' });
    expect(window.location.hash).toBe('#/');
    expect(listener).toHaveBeenCalledExactlyOnceWith({ name: 'home' });
  });
});

const settle = () => new Promise((r) => setTimeout(r, 60));

async function pressBack(): Promise<void> {
  window.history.go(-1);
  await settle();
}

describe('leave guards on Back and Forward traversal', () => {
  async function startOnStudentAfterHome(): Promise<Router> {
    const r = start('#/');
    await r.navigate(student('abc'));
    return r;
  }

  it('a refused Back keeps the route, address and index, and asks the guard exactly once', async () => {
    const r = await startOnStudentAfterHome();
    const idx = historyIdx();
    const guard = vi.fn(() => false);
    r.registerLeaveGuard(guard);

    await pressBack();

    expect(guard).toHaveBeenCalledExactlyOnceWith({ name: 'home' });
    expect(r.current).toEqual(student('abc'));
    expect(window.location.hash).toBe('#/students/abc');
    expect(historyIdx()).toBe(idx);
  });

  it('shows the current route in the address while the guard is still deciding', async () => {
    const r = await startOnStudentAfterHome();
    r.registerLeaveGuard(() => new Promise<boolean>(() => {}));

    await pressBack();

    expect(r.current).toEqual(student('abc'));
    expect(window.location.hash).toBe('#/students/abc');
  });

  it('one more Back after a refused Back leaves for the earlier route', async () => {
    const r = await startOnStudentAfterHome();
    let answer = false;
    r.registerLeaveGuard(() => answer);

    await pressBack();
    answer = true;
    await pressBack();

    expect(r.current).toEqual({ name: 'home' });
    expect(window.location.hash).toBe('#/');
  });

  it('still takes a single Back to leave after two refusals in a row', async () => {
    const r = await startOnStudentAfterHome();
    let answer = false;
    r.registerLeaveGuard(() => answer);

    await pressBack();
    await pressBack();
    answer = true;
    await pressBack();

    expect(r.current).toEqual({ name: 'home' });
    expect(window.location.hash).toBe('#/');
  });

  it('an allowed Back lands on the target, asks the guard once and notifies once', async () => {
    const r = await startOnStudentAfterHome();
    const guard = vi.fn(() => true);
    r.registerLeaveGuard(guard);
    const listener = vi.fn();
    r.subscribe(listener);
    listener.mockClear();
    const idx = historyIdx();

    await pressBack();

    expect(guard).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledExactlyOnceWith({ name: 'home' });
    expect(r.current).toEqual({ name: 'home' });
    expect(window.location.hash).toBe('#/');
    expect(historyIdx()).toBe(idx - 1);
  });

  it('Forward after an allowed Back returns to the left route without asking again once the guard is gone', async () => {
    const r = await startOnStudentAfterHome();
    const off = r.registerLeaveGuard(() => true);
    await pressBack();
    off();

    window.history.go(1);
    await settle();

    expect(r.current).toEqual(student('abc'));
    expect(window.location.hash).toBe('#/students/abc');
  });

  it('a refused typed hash keeps the route and address and adds no rewritten entry', async () => {
    const r = await startOnStudentAfterHome();
    r.registerLeaveGuard(() => false);
    const idx = historyIdx();

    window.location.hash = '#/';
    await settle();

    expect(r.current).toEqual(student('abc'));
    expect(window.location.hash).toBe('#/students/abc');
    expect(historyIdx()).toBe(idx);

    // The refused target stays as a forward entry, so Forward asks again rather than hitting a dead entry.
    const guard = vi.fn(() => false);
    r.registerLeaveGuard(guard);
    window.history.go(1);
    await settle();
    expect(guard).toHaveBeenCalledWith({ name: 'home' });
  });
});
