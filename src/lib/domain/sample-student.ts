import { DEFAULT_EPISODE_DESCRIPTION, type Student } from './model';

/** The original's pretend log, used only by the sample report. Never stored. */
export const SAMPLE_STUDENT: Student = {
  id: 'sample',
  label: 'Pretend student',
  skills: ['Ask for help', 'Walk away', 'Ask for a break'],
  episodeDescription: DEFAULT_EPISODE_DESCRIPTION,
  episodes: [
    {
      id: 'sample-1',
      localDateTime: '2026-11-16T10:38',
      setting: 'recess',
      justBefore: 'W',
      hit: true,
      skill: '',
    },
    {
      id: 'sample-2',
      localDateTime: '2026-11-16T11:42',
      setting: 'lunch',
      justBefore: 'U',
      hit: true,
      skill: '',
    },
    {
      id: 'sample-3',
      localDateTime: '2026-11-17T10:44',
      setting: 'recess',
      justBefore: 'W',
      hit: false,
      skill: 'Ask for help',
    },
    {
      id: 'sample-4',
      localDateTime: '2026-11-19T09:16',
      setting: 'independent',
      justBefore: 'D',
      hit: true,
      skill: '',
    },
    {
      id: 'sample-5',
      localDateTime: '2026-11-19T10:41',
      setting: 'recess',
      justBefore: 'W',
      hit: true,
      skill: 'Ask for help',
    },
    {
      id: 'sample-6',
      localDateTime: '2026-11-19T10:49',
      setting: 'recess',
      justBefore: 'W',
      hit: true,
      skill: '',
    },
    {
      id: 'sample-7',
      localDateTime: '2026-11-20T11:08',
      setting: 'recess',
      justBefore: 'P',
      hit: true,
      skill: '',
    },
    {
      id: 'sample-8',
      localDateTime: '2026-11-20T12:55',
      setting: 'centers',
      justBefore: 'T',
      hit: false,
      skill: 'Walk away',
    },
  ],
};

export const SAMPLE_STATUS = 'Showing a pretend log.';
