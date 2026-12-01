import { describe, it, expect } from 'vitest';
import type { Episode, JustBeforeCode, SettingCode } from './model';
import { CHART_GUIDANCE, CHART_PURPOSE, chartText } from './report-charts';

let seq = 0;
function episode(
  localDateTime: string,
  opts: { setting?: SettingCode; justBefore?: JustBeforeCode } = {},
): Episode {
  return {
    id: `e${seq++}`,
    setting: opts.setting ?? 'recess',
    justBefore: opts.justBefore ?? 'U',
    hit: true,
    skill: '',
    localDateTime,
  };
}
/** n episodes of one setting, on distinct minutes of the given date. */
function settingEpisodes(setting: SettingCode, n: number, date = '2026-11-16', hour = '09') {
  return Array.from({ length: n }, (_, i) => episode(`${date}T${hour}:${10 + i}`, { setting }));
}
function beforeEpisodes(justBefore: JustBeforeCode, n: number, date = '2026-11-16', hour = '09') {
  return Array.from({ length: n }, (_, i) => episode(`${date}T${hour}:${10 + i}`, { justBefore }));
}
// Mon 16 – Fri 20 Nov 2026
const DAYS = ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20'];
const SAT = '2026-11-21';
const caption = (list: Episode[], kind: Parameters<typeof chartText>[1]) =>
  chartText(list, kind).caption;

describe('chartText caption for the before chart', () => {
  it('names the single top known choice', () => {
    const list = [...beforeEpisodes('W', 2), ...beforeEpisodes('T', 1, '2026-11-16', '10')];
    expect(caption(list, 'before')).toBe('Waiting for a turn was recorded just before 2 episodes.');
  });

  it('lists tied known leaders in first-appearance order then the unknown note', () => {
    const list = [
      episode('2026-11-16T09:00', { justBefore: 'L' }),
      episode('2026-11-16T09:01', { justBefore: 'T' }),
      episode('2026-11-16T09:02', { justBefore: 'U' }),
    ];
    expect(caption(list, 'before')).toBe(
      'Lost a game or turn was recorded just before 1 episode. Peer took an item was recorded just before 1 episode. What happened just before was unknown in 1 episode.',
    );
  });

  it('reports only the unknown note when every episode is Unknown', () => {
    expect(caption(beforeEpisodes('U', 3), 'before')).toBe(
      'What happened just before was unknown in 3 episodes.',
    );
  });

  it('uses the recorded-just-before form for a single known episode', () => {
    expect(caption(beforeEpisodes('T', 1), 'before')).toBe(
      'Peer took an item was recorded just before 1 episode.',
    );
  });
});

describe('chartText caption for the day chart', () => {
  it('says each school day when Monday to Friday are all tied', () => {
    const one = DAYS.map((d) => episode(`${d}T09:00`));
    expect(caption(one, 'day')).toBe(
      '1 episode was recorded each school day. No single day stood out.',
    );
    const two = DAYS.flatMap((d) => [episode(`${d}T09:00`), episode(`${d}T09:05`)]);
    expect(caption(two, 'day')).toBe(
      '2 episodes were recorded each school day. No single day stood out.',
    );
  });

  it('names tied days in first-appearance order when all are tied but not Monday to Friday', () => {
    const wedMon = [episode('2026-11-18T09:00'), episode('2026-11-23T09:00')];
    expect(caption(wedMon, 'day')).toBe(
      'Wednesday and Monday each had 1 episode recorded. No single day stood out.',
    );
    const five = [...DAYS.slice(0, 4), SAT].map((d) => episode(`${d}T09:00`));
    expect(caption(five, 'day')).toBe(
      'Monday, Tuesday, Wednesday, Thursday, and Saturday each had 1 episode recorded. No single day stood out.',
    );
  });

  it('does not add the no-standout sentence when only some days lead', () => {
    const list = [
      episode('2026-11-16T09:00'),
      episode('2026-11-16T09:05'),
      episode('2026-11-17T09:00'),
      episode('2026-11-17T09:05'),
      episode('2026-11-20T09:00'),
    ];
    expect(caption(list, 'day')).toBe('Monday and Tuesday each had 2 episodes recorded.');
  });

  it('falls through to the count form for a single day with several episodes', () => {
    const list = [episode('2026-11-16T09:00'), episode('2026-11-16T09:05')];
    expect(caption(list, 'day')).toBe('Monday had 2 of the 2 recorded episodes.');
  });
});

describe('chartText caption for single, tied and leading categories', () => {
  it('says one episode was recorded with its category', () => {
    expect(caption([episode('2026-11-17T09:00')], 'day')).toBe(
      'One episode was recorded (Tuesday).',
    );
    expect(caption([episode('2026-11-16T10:15')], 'time')).toBe(
      'One episode was recorded (10–11 a.m.).',
    );
  });

  it('names tied leaders in first-appearance order', () => {
    const list = [
      ...settingEpisodes('recess', 2),
      ...settingEpisodes('lunch', 2, '2026-11-16', '10'),
      ...settingEpisodes('arrival', 1, '2026-11-16', '11'),
    ];
    expect(caption(list, 'setting')).toBe('Recess and Lunch each had 2 episodes recorded.');
  });

  it('states the leader share of all episodes', () => {
    const list = [
      ...settingEpisodes('recess', 3),
      ...settingEpisodes('lunch', 2, '2026-11-16', '10'),
    ];
    expect(caption(list, 'setting')).toBe('Recess had 3 of the 5 recorded episodes.');
  });
});

describe('chartText purpose', () => {
  it('returns the fixed purpose sentence for each chart', () => {
    const list = [episode('2026-11-16T09:00')];
    for (const kind of ['day', 'time', 'setting', 'before'] as const) {
      expect(chartText(list, kind).purpose).toBe(CHART_PURPOSE[kind]);
    }
    expect(CHART_PURPOSE.before).toBe(
      'Knowing what happened just before an episode helps teachers look for situations that come up repeatedly and plan when to remind the student about a skill they’re working on.',
    );
    expect(CHART_PURPOSE.day).toBe(
      'Looking at episodes across the week helps us see whether they tend to be recorded on particular days or are spread across the week.',
    );
    expect(CHART_PURPOSE.time).toBe(
      'Knowing when episodes are recorded helps teachers look for patterns and plan when the student may benefit most from extra support.',
    );
    expect(CHART_PURPOSE.setting).toBe(
      'Knowing where episodes are recorded and what the student was doing helps teachers decide where to observe more closely and where extra support may help.',
    );
  });
});

describe('chartText guidance', () => {
  it('has the original guidance wording for each chart', () => {
    expect(CHART_GUIDANCE.day).toBe(
      'If several episodes were recorded on the same day of the week, think about what may be different for the student on that day. Consider the school schedule, activities the student looks forward to or finds difficult, and interactions with classmates. It may also help to talk about recent events or upcoming plans outside school.',
    );
    expect(CHART_GUIDANCE.time).toBe(
      'If several episodes were recorded around the same time of day, think about what the student was doing then or getting ready to do. For example, was the student starting independent work, waiting in line for lunch, or coming in from recess?',
    );
    expect(CHART_GUIDANCE.setting).toBe(
      'If more episodes were recorded during one activity, consider how much time the student spends in that activity and what usually happens while they’re there.',
    );
    expect(CHART_GUIDANCE.before).toBe(
      'If the same event was recorded before several episodes, think about what was happening at that moment and what about the situation may have felt challenging for the student.',
    );
  });

  it('shows before guidance when a known choice has two episodes', () => {
    const waiting = [...beforeEpisodes('W', 2), ...beforeEpisodes('U', 1, '2026-11-16', '10')];
    expect(chartText(waiting, 'before').guidance).toBe(CHART_GUIDANCE.before);
    const tied = [...beforeEpisodes('W', 2), ...beforeEpisodes('T', 2, '2026-11-16', '10')];
    expect(chartText(tied, 'before').guidance).toBe(CHART_GUIDANCE.before);
  });

  it('omits before guidance when only Unknown reaches two', () => {
    const list = [...beforeEpisodes('U', 3), ...beforeEpisodes('T', 1, '2026-11-16', '10')];
    expect(chartText(list, 'before').guidance).toBeNull();
  });

  it('shows guidance when the top category beats the second and has at least two', () => {
    const lead = [
      ...settingEpisodes('recess', 2),
      ...settingEpisodes('lunch', 1, '2026-11-16', '10'),
    ];
    expect(chartText(lead, 'setting').guidance).toBe(CHART_GUIDANCE.setting);
    expect(chartText(settingEpisodes('recess', 2), 'setting').guidance).toBe(
      CHART_GUIDANCE.setting,
    );
  });

  it('omits guidance for a tie at the top or when the top count is one', () => {
    const tie = [
      ...settingEpisodes('recess', 2),
      ...settingEpisodes('lunch', 2, '2026-11-16', '10'),
    ];
    expect(chartText(tie, 'setting').guidance).toBeNull();
    const ones = [
      ...settingEpisodes('recess', 1),
      ...settingEpisodes('lunch', 1, '2026-11-16', '10'),
    ];
    expect(chartText(ones, 'setting').guidance).toBeNull();
  });
});
