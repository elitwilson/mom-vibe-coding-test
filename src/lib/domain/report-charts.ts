import type { Episode } from './model';
import { REPORT_DAYS, formatEnglishList } from './report-categories';
import type { ChartKind } from './report-figures';
import { rankedCategories } from './report-figures';
import { episodeCountText } from './student-summary';

export interface ChartText {
  caption: string;
  purpose: string;
  guidance: string | null;
}

export const CHART_PURPOSE: Readonly<Record<ChartKind, string>> = {
  day: 'Looking at episodes across the week helps us see whether they tend to be recorded on particular days or are spread across the week.',
  time: 'Knowing when episodes are recorded helps teachers look for patterns and plan when the student may benefit most from extra support.',
  setting:
    'Knowing where episodes are recorded and what the student was doing helps teachers decide where to observe more closely and where extra support may help.',
  before:
    'Knowing what happened just before an episode helps teachers look for situations that come up repeatedly and plan when to remind the student about a skill they’re working on.',
};

export const CHART_GUIDANCE: Readonly<Record<ChartKind, string>> = {
  day: 'If several episodes were recorded on the same day of the week, think about what may be different for the student on that day. Consider the school schedule, activities the student looks forward to or finds difficult, and interactions with classmates. It may also help to talk about recent events or upcoming plans outside school.',
  time: 'If several episodes were recorded around the same time of day, think about what the student was doing then or getting ready to do. For example, was the student starting independent work, waiting in line for lunch, or coming in from recess?',
  setting:
    'If more episodes were recorded during one activity, consider how much time the student spends in that activity and what usually happens while they’re there.',
  before:
    'If the same event was recorded before several episodes, think about what was happening at that moment and what about the situation may have felt challenging for the student.',
};

type Ranked = ReturnType<typeof rankedCategories>;

function beforeCaption(ranked: Ranked): string {
  const unknown = ranked.find((item) => item.label === 'Unknown')?.count ?? 0;
  const known = ranked.filter((item) => item.label !== 'Unknown');
  const note = unknown
    ? `What happened just before was unknown in ${episodeCountText(unknown)}.`
    : '';
  if (known.length === 0) return note;
  const patterns = known
    .filter((item) => item.count === known[0].count)
    .map((item) => `${item.label} was recorded just before ${episodeCountText(item.count)}.`);
  return [...patterns, note].filter(Boolean).join(' ');
}

function caption(ranked: Ranked, kind: ChartKind): string {
  if (kind === 'before') return beforeCaption(ranked);
  const { label, count } = ranked[0];
  const leaders = ranked.filter((item) => item.count === count);
  const names = formatEnglishList(leaders.map((item) => item.label));
  const total = ranked.reduce((sum, item) => sum + item.count, 0);
  if (kind === 'day' && leaders.length === ranked.length && leaders.length > 1) {
    const schoolWeek = REPORT_DAYS.slice(0, 5);
    if (leaders.length === 5 && schoolWeek.every((day) => leaders.some((l) => l.label === day))) {
      return `${episodeCountText(count)} ${count === 1 ? 'was' : 'were'} recorded each school day. No single day stood out.`;
    }
    return `${names} each had ${episodeCountText(count)} recorded. No single day stood out.`;
  }
  if (total === 1) return `One episode was recorded (${label}).`;
  if (leaders.length > 1) return `${names} each had ${episodeCountText(count)} recorded.`;
  return `${label} had ${count} of the ${total} recorded episodes.`;
}

function showsGuidance(ranked: Ranked, kind: ChartKind): boolean {
  if (kind === 'before') return ranked.some((item) => item.label !== 'Unknown' && item.count >= 2);
  return ranked[0].count >= 2 && ranked[0].count > (ranked[1]?.count ?? 0);
}

export function chartText(episodes: readonly Episode[], kind: ChartKind): ChartText {
  const ranked = rankedCategories(episodes, kind);
  return {
    caption: caption(ranked, kind),
    purpose: CHART_PURPOSE[kind],
    guidance: showsGuidance(ranked, kind) ? CHART_GUIDANCE[kind] : null,
  };
}
