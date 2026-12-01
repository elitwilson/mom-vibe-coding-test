import { describe, it, expect } from 'vitest';
import type { Episode, JustBeforeCode, SettingCode } from './model';
import {
  CHART_KINDS,
  summaryCounts,
  chartBuckets,
  settingJustBeforeRows,
  entryRows,
} from './report-figures';

function episode(
  localDateTime: string,
  opts: { hit?: boolean; skill?: string; setting?: SettingCode; justBefore?: JustBeforeCode } = {},
): Episode {
  return {
    id: localDateTime + (opts.setting ?? '') + (opts.justBefore ?? ''),
    setting: opts.setting ?? 'recess',
    justBefore: opts.justBefore ?? 'U',
    hit: opts.hit ?? true,
    skill: opts.skill ?? '',
    localDateTime,
  };
}
const plain = (s: string) => s.replace(/[\u202f\u00a0]/g, ' ');

describe('summaryCounts', () => {
  it('counts logged episodes and each outcome in label order', () => {
    const list = [
      episode('2026-11-16T09:00'),
      episode('2026-11-16T09:01', { hit: false, skill: 'Ask' }),
      episode('2026-11-16T09:02', { hit: false, skill: 'Ask' }),
      episode('2026-11-16T09:03', { skill: 'Ask' }),
    ];
    expect(summaryCounts(list)).toEqual([
      { label: 'Logged episodes', count: 4 },
      { label: 'Hit only', count: 1 },
      { label: 'Used a skill without hitting', count: 2 },
      { label: 'Hit and also tried a skill', count: 1 },
    ]);
  });

  it('keeps zero counts present', () => {
    expect(summaryCounts([episode('2026-11-16T09:00')])).toEqual([
      { label: 'Logged episodes', count: 1 },
      { label: 'Hit only', count: 1 },
      { label: 'Used a skill without hitting', count: 0 },
      { label: 'Hit and also tried a skill', count: 0 },
    ]);
  });
});

describe('chartBuckets', () => {
  it('lists the charts in report order', () => {
    expect(CHART_KINDS).toEqual(['day', 'time', 'setting', 'before']);
  });

  it('returns every category in category order with zeros', () => {
    const list = [
      episode('2026-11-16T09:00', { setting: 'recess' }),
      episode('2026-11-17T09:00', { setting: 'recess' }),
      episode('2026-11-18T09:00', { setting: 'lunch' }),
    ];
    expect(chartBuckets(list, 'day')).toHaveLength(7);
    expect(chartBuckets(list, 'time')).toHaveLength(6);
    expect(chartBuckets(list, 'before')).toHaveLength(7);
    const setting = chartBuckets(list, 'setting');
    expect(setting).toHaveLength(9);
    expect(setting.map((b) => b.label)).toEqual([
      'Arrival',
      'Whole-group instruction',
      'Independent work',
      'Small group',
      'Partner / group work',
      'Hallway / transition',
      'Centers / free play',
      'Recess',
      'Lunch',
    ]);
    expect(setting.map((b) => b.count)).toEqual([0, 0, 0, 0, 0, 0, 0, 2, 1]);
  });

  it('counts days and time groups from the episodes', () => {
    const list = [episode('2026-11-16T09:00'), episode('2026-11-18T13:30')];
    expect(chartBuckets(list, 'day').map((b) => b.count)).toEqual([1, 0, 1, 0, 0, 0, 0]);
    expect(chartBuckets(list, 'time').map((b) => b.count)).toEqual([0, 1, 0, 0, 0, 1]);
  });

  it('orders just-before buckets with Adult before Unknown', () => {
    const list = [episode('2026-11-16T09:00', { justBefore: 'D' })];
    const labels = chartBuckets(list, 'before').map((b) => b.label);
    expect(labels.slice(-2)).toEqual(['Adult gave a direction or correction', 'Unknown']);
    expect(chartBuckets(list, 'before')[5].count).toBe(1);
  });
});

describe('settingJustBeforeRows', () => {
  it('groups pairs by total descending, ties in first-appearance order, splitting outcomes', () => {
    const list = [
      episode('2026-11-16T09:00', { setting: 'lunch', justBefore: 'W' }),
      episode('2026-11-16T09:10', { setting: 'recess', justBefore: 'T', skill: 'Ask' }),
      episode('2026-11-16T09:20', { setting: 'recess', justBefore: 'T', hit: false, skill: 'Ask' }),
      episode('2026-11-16T09:30', { setting: 'lunch', justBefore: 'W' }),
      episode('2026-11-16T09:40', { setting: 'arrival', justBefore: 'U' }),
    ];
    expect(settingJustBeforeRows([...list].reverse())).toEqual([
      {
        setting: 'Lunch',
        justBefore: 'Waiting for a turn',
        hitOnly: 2,
        skillOnly: 0,
        both: 0,
        total: 2,
      },
      {
        setting: 'Recess',
        justBefore: 'Peer took an item',
        hitOnly: 0,
        skillOnly: 1,
        both: 1,
        total: 2,
      },
      { setting: 'Arrival', justBefore: 'Unknown', hitOnly: 1, skillOnly: 0, both: 0, total: 1 },
    ]);
  });
});

describe('entryRows', () => {
  it('describes each episode oldest first with localized date and time', () => {
    const later = episode('2026-11-17T10:00');
    const first = episode('2026-11-16T09:05', {
      hit: false,
      skill: 'Ask for help',
      setting: 'recess',
      justBefore: 'W',
    });
    const rows = entryRows([later, first], 'en-US').map((r) => ({ ...r, time: plain(r.time) }));
    expect(rows[0]).toEqual({
      date: 'Nov 16, 2026',
      weekday: 'Monday',
      time: '9:05 AM',
      setting: 'Recess',
      justBefore: 'Waiting for a turn',
      outcome: 'Used a skill without hitting',
      skill: 'Ask for help',
    });
    expect(rows[1].date).toBe('Nov 17, 2026');
    expect(rows[1].skill).toBe('');
    expect(rows[1].outcome).toBe('Hit only');
  });
});
