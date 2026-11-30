<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import Banner from './lib/components/Banner.svelte';
  import type { LogSnapshot, StudentLog } from './lib/domain/student-log';
  import type { Router } from './lib/navigation/router';
  import type { Route } from './lib/navigation/routes';
  import { createNotices } from './lib/screens/notice.svelte';
  import RecordScreen from './lib/screens/RecordScreen.svelte';
  import SkillsScreen from './lib/screens/SkillsScreen.svelte';
  import StudentScreen from './lib/screens/StudentScreen.svelte';
  import StudentsScreen from './lib/screens/StudentsScreen.svelte';

  let { log, router }: { log: StudentLog; router: Router } = $props();

  const notices = createNotices();

  let noticeAtLastRouteChange: string | null = null;
  let routeChangeSeen = false;

  let snapshot = $state<LogSnapshot>({
    students: [],
    mode: 'saving',
    updatedFromAnotherWindow: false,
  });
  let route = $state<Route>({ name: 'home' });

  // Subscribed during initialization so the immediate calls set state before first render.
  /* svelte-ignore state_referenced_locally */
  const stopLog = log.subscribe((next) => {
    snapshot = next;
  });
  /* svelte-ignore state_referenced_locally */
  const stopRouter = router.subscribe((next) => {
    route = next;
    // A notice lasts for one screen: one already current at the previous route change is stale.
    if (routeChangeSeen && notices.current !== null && notices.current === noticeAtLastRouteChange)
      notices.clear();
    noticeAtLastRouteChange = notices.current;
    routeChangeSeen = true;
  });
  onDestroy(() => {
    stopLog();
    stopRouter();
  });

  // A student or skills route whose student does not exist shows home (and is redirected below).
  const routeStudent = $derived.by(() => {
    const current = route;
    return current.name === 'home'
      ? undefined
      : snapshot.students.find((s) => s.id === current.studentId);
  });
  const view = $derived(
    routeStudent && route.name === 'student'
      ? ({ name: 'student', student: routeStudent } as const)
      : routeStudent && route.name === 'skills'
        ? ({ name: 'skills', student: routeStudent } as const)
        : routeStudent && route.name === 'record'
          ? ({ name: 'record', student: routeStudent } as const)
          : ({ name: 'home' } as const),
  );

  $effect(() => {
    if (route.name !== 'home' && !routeStudent) router.replace({ name: 'home' });
  });

  $effect(() => {
    document.title =
      view.name === 'student'
        ? `${view.student.label} – Safe Hands Log`
        : view.name === 'skills'
          ? `Skills for ${view.student.label} – Safe Hands Log`
          : view.name === 'record'
            ? `Record an episode for ${view.student.label} – Safe Hands Log`
            : 'Students – Safe Hands Log';
  });

  function focusHeading() {
    const h1 = document.querySelector<HTMLElement>('main h1');
    if (!h1) return;
    if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
    h1.focus();
  }

  let lastViewKey: string | undefined;
  $effect(() => {
    const key = view.name === 'home' ? 'home' : `${view.name}:${view.student.id}`;
    const changed = lastViewKey !== undefined && lastViewKey !== key;
    lastViewKey = key;
    if (changed) void tick().then(focusHeading);
  });

  async function dismissNotice() {
    notices.clear();
    await tick();
    focusHeading();
  }

  async function dismissBanner() {
    log.clearUpdatedFromAnotherWindow();
    // The focused Dismiss button is removed, so keep keyboard users on the page.
    await tick();
    focusHeading();
  }
</script>

<header class="border-b border-border bg-surface">
  <div class="mx-auto max-w-5xl px-4 py-3">
    <p class="text-lg font-semibold">Safe Hands Log</p>
  </div>
</header>
<main class="mx-auto flex max-w-5xl flex-col gap-6 p-4">
  {#if snapshot.updatedFromAnotherWindow}
    <Banner ondismiss={dismissBanner} dismissLabel="Dismiss">
      Changes made in another Safe Hands Log window are now shown here.
    </Banner>
  {/if}
  {#if notices.current}
    <Banner tone="success" ondismiss={dismissNotice} dismissLabel="Dismiss">
      {notices.current}
    </Banner>
  {/if}
  {#if view.name === 'student'}
    <StudentScreen {log} {router} {notices} student={view.student} />
  {:else if view.name === 'skills'}
    <SkillsScreen {log} {router} {notices} student={view.student} />
  {:else if view.name === 'record'}
    <RecordScreen {log} {router} {notices} student={view.student} />
  {:else}
    <StudentsScreen {log} {router} students={snapshot.students} {notices} />
  {/if}
</main>
