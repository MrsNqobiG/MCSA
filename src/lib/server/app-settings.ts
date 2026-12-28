import askLimits from '../../../config/ask-expert.v0.json';
import grootman from '../../../config/grootman.v0.json';
import retention from '../../../config/retention.v0.json';
import onePost from '../../../config/one-post.v0.json';
import dm from '../../../config/dm.v0.json';
import crews from '../../../config/crews-community.v0.json';
import followups from '../../../config/booking-followups.v0.json';
import burst from '../../../config/spam-burst.v0.json';
import course from '../../../config/session-course.v0.json';
import breaks from '../../../config/expert-breaks.v0.json';
import type { Setting } from './grootman-settings';
import { MOST_OPEN } from './ask-expert';
import { LONGEST_HOURS } from './shifts';
import { QUIET_DAYS, RECHECK_MONTHS } from './staff-access';
import { NAME_HOURS, OPEN_DAYS } from './approvals';
import { REVIEW_HOURS } from './break-glass';
import { aiSettings } from './env';

/** F213 (AD-14) — the numbers the app runs on, read from where the app reads them, so this page cannot drift. Nothing clinical is here. */
const none = (n: number | null, unit: string) => (n === null ? null : `${n} ${unit}`);
export const appSettings = (): Setting[] => [
  { name: 'Money for AI each month', state: 'open', value: null, what: 'AI is not paid for by the app today.' },
  { name: 'Free sessions from one sponsor', state: 'open', value: null, what: 'There is no limit for all sponsors. An admin types the number when he adds one.' },
  { name: 'How often a man can say he is worried about another', state: 'open', value: null, what: 'The app cannot send this yet, so there is nothing to limit.' },
  { name: 'Sessions kept for a man who has started', state: 'standIn', value: `${course.sessions} in all, until ${course.holdDays} days after his last one`, what: 'You and the clinical lead decide this.' },
  { name: 'When a professional is offered a break', state: breaks.offerAfter.hoursOnCall === null && breaks.offerAfter.reviewedToday === null ? 'open' : 'standIn',
    value: [none(breaks.offerAfter.hoursOnCall, 'hours on call'), none(breaks.offerAfter.reviewedToday, 'posts looked at')].filter(Boolean).join(', or ') || null, what: 'He can always take one himself. You and the clinical lead decide this.' },
  { name: 'Time to undo deleting an account', state: 'standIn', value: `${retention.deletionGraceDays} days`, what: 'The lawyer sets this one.' },
  { name: 'Time to change a post', state: 'standIn', value: `${onePost.editWindowMinutes} minutes`, what: '' },
  { name: 'Time to change a message', state: 'standIn', value: `${dm.editWindowMinutes} minutes`, what: '' },
  { name: 'New conversations a man can start', state: 'standIn', value: `${dm.maxNewThreadsPerDay} a day`, what: '' },
  { name: 'Messages a man can send', state: 'standIn', value: `${dm.maxMessagesPerHour} an hour`, what: '' },
  { name: 'Crews a man can be in', state: 'standIn', value: `${crews.crews.maxCrewsPerMan} at most`, what: '' },
  { name: 'A session request nobody answered shows up here after', state: 'standIn', value: `${followups.unansweredHours} hours`, what: '' },
  { name: 'Answers about a session are shown in groups of', state: 'standIn', value: `${followups.groupOf} men`, what: 'Smaller groups are never shown, so nobody can be picked out.' },
  { name: 'Almost the same post, many times', state: 'standIn', value: `${burst.fewestPosts} posts in ${burst.lookBackHours} hours`, what: 'Moderators see it after this many.' },
  { name: 'Longest staff shift', state: 'standIn', value: `${LONGEST_HOURS} hours`, what: '' },
  { name: 'A staff role counts as not used after', state: 'standIn', value: `${QUIET_DAYS} days`, what: 'It shows on Who has access. Nothing is taken away by itself.' },
  { name: 'Check a professional on the register again after', state: 'standIn', value: `${RECHECK_MONTHS} months`, what: '' },
  { name: 'A request for two admins runs out after', state: 'standIn', value: `${OPEN_DAYS} days`, what: '' },
  { name: 'A name found from a mark stays visible for', state: 'standIn', value: `${NAME_HOURS} hours`, what: '' },
  { name: 'Time to look at something opened when normally closed', state: 'standIn', value: `${REVIEW_HOURS} hours`, what: '' },
  { name: 'Open questions to professionals', state: 'decided', value: `${MOST_OPEN} at most, each to a different kind (${Object.keys(askLimits.types).length} kinds)`, what: 'Decided on 31 October 2026.' },
  { name: 'Men in a crew', state: 'decided', value: `${crews.crews.maxMembers} at most`, what: 'Decided on 19 October 2026: five to eight men.' },
  { name: 'Men a grootman walks with', state: 'decided', value: `${grootman.startsWithAtMost} at most to start`, what: 'Decided on 31 October 2026.' }
];
export const aiLine = (): string => ({
  off: 'AI is off. It stays off until the lawyer has signed for it.',
  synthetic: 'AI only sees made-up posts, for the demo. It stays off for real posts until the lawyer has signed for it.',
  live: 'AI is on for moderators. The lawyer has signed for it.'
})[aiSettings().mode];
