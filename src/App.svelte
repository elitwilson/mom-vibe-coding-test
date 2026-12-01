<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import Banner from './lib/components/Banner.svelte';
  import type { Episode } from './lib/domain/model';
  import { SAMPLE_STATUS, SAMPLE_STUDENT } from './lib/domain/sample-student';
  import type { LogSnapshot, StudentLog } from './lib/domain/student-log';
  import type { Router } from './lib/navigation/router';
  import { hrefFor, type Route } from './lib/navigation/routes';
  import { createNotices } from './lib/screens/notice.svelte';
  import ReportScreen from './lib/screens/ReportScreen.svelte';
  import RecordScreen from './lib/screens/RecordScreen.svelte';
  import SkillsScreen from './lib/screens/SkillsScreen.svelte';
  import StaffSheetScreen from './lib/screens/StaffSheetScreen.svelte';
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
  // Captured when the route is entered, not re-derived from later snapshots, so an episode deleted
  // by another window leaves the edit screen open and Save changes can report it.
  let openedEpisode = $state<Episode | null>(null);

  // Subscribed during initialization so the immediate calls set state before first render.
  /* svelte-ignore state_referenced_locally */
  const stopLog = log.subscribe((next) => {
    snapshot = next;
  });
  /* svelte-ignore state_referenced_locally */
  const stopRouter = router.subscribe((next) => {
    route = next;
    openedEpisode =
      next.name === 'episode'
        ? (snapshot.students
            .find((s) => s.id === next.studentId)
            ?.episodes.find((e) => e.id === next.episodeId) ?? null)
        : null;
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
    return current.name === 'home' || current.name === 'sample-report'
      ? undefined
      : snapshot.students.find((s) => s.id === current.studentId);
  });
  const view = $derived.by(() => {
    if (route.name === 'sample-report') return { name: 'sample-report' } as const;
    if (!routeStudent) return { name: 'home' } as const;
    switch (route.name) {
      case 'student':
        return { name: 'student', student: routeStudent } as const;
      case 'skills':
        return { name: 'skills', student: routeStudent } as const;
      case 'record':
        return { name: 'record', student: routeStudent } as const;
      case 'staff-sheet':
        return { name: 'staff-sheet', student: routeStudent } as const;
      case 'report':
        return { name: 'report', student: routeStudent } as const;
      case 'episode':
        return openedEpisode
          ? ({ name: 'episode', student: routeStudent, episode: openedEpisode } as const)
          : ({ name: 'home' } as const);
      default:
        return { name: 'home' } as const;
    }
  });

  $effect(() => {
    if (route.name !== 'home' && route.name !== 'sample-report' && !routeStudent)
      router.replace({ name: 'home' });
    else if (route.name === 'episode' && routeStudent && openedEpisode === null)
      router.replace({ name: 'student', studentId: route.studentId });
  });

  $effect(() => {
    document.title =
      view.name === 'student'
        ? `${view.student.label} – Safe Hands Log`
        : view.name === 'skills'
          ? `Skills for ${view.student.label} – Safe Hands Log`
          : view.name === 'record'
            ? `Record an episode for ${view.student.label} – Safe Hands Log`
            : view.name === 'staff-sheet'
              ? `Staff recording sheet for ${view.student.label} – Safe Hands Log`
              : view.name === 'report'
                ? `Report for ${view.student.label} – Safe Hands Log`
                : view.name === 'sample-report'
                  ? `Report for ${SAMPLE_STUDENT.label} – Safe Hands Log`
                  : view.name === 'episode'
                    ? `Edit episode for ${view.student.label} – Safe Hands Log`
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
    const key =
      view.name === 'home'
        ? 'home'
        : view.name === 'sample-report'
          ? 'sample-report'
          : view.name === 'episode'
            ? `episode:${view.student.id}:${view.episode.id}`
            : `${view.name}:${view.student.id}`;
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
  {:else if view.name === 'staff-sheet'}
    <StaffSheetScreen {log} {router} {notices} student={view.student} />
  {:else if view.name === 'report'}
    <ReportScreen student={view.student} />
  {:else if view.name === 'sample-report'}
    <ReportScreen
      student={SAMPLE_STUDENT}
      status={SAMPLE_STATUS}
      back={{ href: hrefFor({ name: 'home' }), label: 'Back to students' }}
    />
  {:else if view.name === 'record'}
    <RecordScreen {log} {router} {notices} student={view.student} />
  {:else if view.name === 'episode'}
    {#key view.episode.id}
      <RecordScreen {log} {router} {notices} student={view.student} episode={view.episode} />
    {/key}
  {:else}
    <StudentsScreen {log} {router} students={snapshot.students} {notices} />
  {/if}
</main>
