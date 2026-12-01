import type { ChartKind } from '../../domain/report-figures';

export const TEACHER_ONLY_LABEL =
  'Only you see this. It is not part of the report families receive.';

export const SUMMARY_PARAGRAPH =
  'This report summarizes the episodes entered in the Safe Hands Log during the dates shown. It shows when episodes were recorded, what the student was doing, and what happened just before. It also shows how the student responded in challenging situations, including times they used a skill instead of hitting and times they hit and also tried a skill. Seeing where the student is already using these skills helps everyone working with them build on that progress and reduce hitting.';

export const NEXT_WEEK_TITLE = 'What to try next week';

export const CHART_NOTE =
  'A zero means no episodes were logged for that category. The log reflects what people noticed and recorded.';

export const CHART_TITLES: Readonly<Record<ChartKind, string>> = {
  day: 'Day of the week',
  time: 'Time of day',
  setting: 'Setting or activity',
  before: 'What happened just before',
};

export const SETTING_JUST_BEFORE_TITLE = 'Setting and what happened just before';
export const SETTING_JUST_BEFORE_HEADERS: readonly string[] = [
  'Setting',
  'What happened just before',
  'Hit only',
  'Skill only',
  'Both',
  'Total',
];

export const ENTRIES_TITLE = 'Individual entries';
export const ENTRIES_HEADERS: readonly string[] = [
  'Date',
  'Day',
  'Time',
  'Setting',
  'What happened just before',
  'Outcome',
  'Replacement skill',
];

export const PRINT_TITLE = 'Safe Hands Log · Student report';
export const PRINT_BUTTON_LABEL = 'Print report';
export const INCLUDE_ENTRIES_LABEL = 'Include individual entries in print';
export const PRINT_HELP_BEFORE = 'If the print window doesn’t open, click Save printable copy.';
export const PRINT_HELP_UNAVAILABLE = 'Printing is unavailable here. Click Save printable copy.';
export const SAVE_COPY_LABEL = 'Save printable copy';
export function printableSavedHelp(filename: string): string {
  return `Look in Downloads for ${filename}. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac.`;
}
export function appendixHeading(name: string): string {
  return `Episode details · ${name}`;
}

export const INCLUDE_COMMENTS_LABEL = 'Include teacher comments';
export const COMMENTS_TITLE = 'Teacher comments';
export const COMMENTS_PLACEHOLDER = 'Type comments to share with the family';
