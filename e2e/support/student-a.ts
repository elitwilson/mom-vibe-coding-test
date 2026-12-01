import { DEFAULT_EPISODE_DESCRIPTION, type Student } from '../../src/lib/domain/model.ts';

/** Pretend student used for guide screenshots. Lives in e2e support only; the app never imports it. */
export const STUDENT_A: Student = {
  id: 'student-a',
  label: 'Student A',
  skills: ['Ask for help', 'Step away'],
  episodeDescription: DEFAULT_EPISODE_DESCRIPTION,
  episodes: [
    {
      id: 'a-1',
      setting: 'independent',
      justBefore: 'D',
      hit: true,
      skill: '',
      localDateTime: '2026-11-23T09:20',
    },
    {
      id: 'a-2',
      setting: 'recess',
      justBefore: 'T',
      hit: false,
      skill: 'Ask for help',
      localDateTime: '2026-11-24T10:45',
    },
    {
      id: 'a-3',
      setting: 'transition',
      justBefore: 'P',
      hit: true,
      skill: 'Step away',
      localDateTime: '2026-11-25T13:10',
    },
    {
      id: 'a-4',
      setting: 'centers',
      justBefore: 'W',
      hit: false,
      skill: 'Step away',
      localDateTime: '2026-11-27T14:05',
    },
  ],
};
