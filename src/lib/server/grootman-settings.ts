import cfg from '../../../config/grootman.v0.json';
import { MOST_DAYS } from './grootman-break';

/**
 * F204 (GM-46) — the numbers the grootman side runs on, read from the same place the app reads them, so this page cannot drift.
 * decided: the operator gave the number. standIn: the app needs one to work, and the build picked it. open: nobody has said, and nothing is made up.
 */
export interface Setting { name: string; state: 'decided' | 'standIn' | 'open'; value: string | null; what: string }
const c = cfg, hour = (h: number) => `${String(h).padStart(2, '0')}:00`;
export const grootmanSettings = (): Setting[] => [
  { name: 'Men a grootman walks with', state: 'decided', value: `${c.startsWithAtMost} at most to start`, what: 'Decided on 31 October 2026.' },
  { name: 'Time to undo a step back', state: 'standIn', value: `${c.stepBackUndoHours} hours`, what: 'He can change his mind until then. After it, his men are told.' },
  { name: 'Longest break', state: 'standIn', value: `${MOST_DAYS} days`, what: 'Longer than this is a step back.' },
  { name: 'Hours to plan a talk', state: 'standIn', value: `${hour(c.checkIn.fromHour)} to ${hour(c.checkIn.toHour)}`, what: 'The earliest and latest time the two of them can pick.' },
  { name: 'How far ahead a talk can be', state: 'standIn', value: `${c.checkIn.mostDaysAhead} days`, what: '' },
  { name: 'Reminder before a talk', state: 'standIn', value: `${c.checkIn.remindMinutes} minutes`, what: '' },
  { name: 'Tasks a man has at once', state: 'standIn', value: `${c.tasks.mostAtOnce} at most`, what: '' },
  { name: 'Training hours', state: 'open', value: null, what: 'How long a man trains before he walks with anyone. Training is not built.' },
  { name: 'What it takes to be accepted', state: 'open', value: null, what: 'Who may apply, and what is good enough. Applications are not built.' },
  { name: 'How often he can say a man may not be safe', state: 'open', value: null, what: 'There is no limit. The button opens the help options, and nothing is sent.' },
  { name: 'Hours for messages', state: 'open', value: null, what: 'There is no limit. A man and his grootman can write at any hour.' }
];
