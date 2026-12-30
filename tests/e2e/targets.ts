import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import type { Locator, Page } from '@playwright/test';
import { generate } from 'otplib';
export { settled } from './settled';

/**
 * The one list of everything the accessibility audits visit (a11y sweep, scan steps): the 37
 * mock-up screens by deep link, the overlay/variant states, every native page — and the two
 * staff pages signed in (accessibility addendum v3.4, H1). Both specs import this so they can
 * never drift apart.
 */
export const MOCKUP_SCREENS = [
  'landing', 'role', 'popia', 'consent', 'avatar', 'home', 'composer', 'crisis', 'help', 'room', 'rooms',
  'rally', 'map', 'profile', 'member', 'search', 'saved', 'roomSettings', 'dms', 'dm', 'experts',
  'expertProfile', 'book', 'bigbro', 'notifs', 'learn', 'lesson', 'settings', 'privacy', 'pro1', 'pro2',
  'pro3', 'expert', 'session', 'health', 'mod', 'escalation'
];
export type Target = { name: string; url: string; group: 'mock-up' | 'native' | 'staff' };

export const TARGETS: Target[] = [
  ...MOCKUP_SCREENS.map((s): Target => ({ name: s, url: `/?screen=${s}`, group: 'mock-up' })),
  { name: 'checkin overlay', url: '/?screen=home&overlay=checkin', group: 'mock-up' },
  { name: 'sticker overlay', url: '/?screen=room&overlay=sticker', group: 'mock-up' },
  { name: 'dm locked', url: '/?screen=dm&dm=locked', group: 'mock-up' },
  { name: '/help', url: '/help', group: 'native' },
  { name: '/help/numbers', url: '/help/numbers', group: 'native' }, // GC1: HP-01 (Gemini batch 01, rewritten)
  { name: '/help/write', url: '/help/write', group: 'native' }, // F82: N23
  { name: '/help/someone-else', url: '/help/someone-else', group: 'native' }, // GC1: N22
  { name: '/signin', url: '/signin', group: 'native' },
  { name: '/recover', url: '/recover', group: 'native' },
  { name: '/directory', url: '/directory', group: 'native' },
  { name: '/numbers', url: '/numbers', group: 'native' }, // F242: N77
  { name: '/transparency', url: '/transparency', group: 'native' }, // F262: N78
  { name: '/indicators', url: '/indicators', group: 'native' }, // F374: N74
  { name: '/access', url: '/access', group: 'native' }, // L403: the accessibility settings (N31)
  { name: '/tools', url: '/tools', group: 'native' }, // L406: Better Man tools
  { name: '/tools/box', url: '/tools/box', group: 'native' },
  { name: '/journal', url: '/journal', group: 'native' }, // L430: Better Man journal (N119)
  { name: '/goals', url: '/goals', group: 'native' }, // L431: Better Man goals (N91/N92)
  { name: '/care (signed out)', url: '/care', group: 'native' }, // M21
  { name: '/privacy/access (signed out)', url: '/privacy/access', group: 'native' }, // L350 N33
  { name: '/privacy/receipts (signed out)', url: '/privacy/receipts', group: 'native' }, // GH1 N34
  { name: '/expert (signed out → 403 page)', url: '/expert', group: 'native' },
  { name: '/review (signed out → 403 page)', url: '/review', group: 'native' },
  { name: '/appeals/new', url: '/appeals/new', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/appeals/outcome', url: '/appeals/outcome', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/ask-expert', url: '/ask-expert', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/ask-expert/mine', url: '/ask-expert/mine', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/bookings/pass-on/[id]', url: '/bookings/pass-on/00000000-0000-4000-8000-000000000000', group: 'native' }, // F222, PR-33
  { name: '/ask-expert/report', url: '/ask-expert/report', group: 'native' }, // F218
  { name: '/ask-expert/sent', url: '/ask-expert/sent', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/avatar/gallery', url: '/avatar/gallery', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/avatar/scene', url: '/avatar/scene', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man', url: '/better-man', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/brothers-fund', url: '/better-man/brothers-fund', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/challenges', url: '/better-man/challenges', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/courses', url: '/better-man/courses', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/lessons', url: '/better-man/lessons', group: 'native' }, // F245
  { name: '/better-man/courses/extra', url: '/better-man/courses/extra', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/journal/privacy', url: '/better-man/journal/privacy', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/tools/patterns', url: '/better-man/tools/patterns', group: 'native' }, // F16: BM-41
  { name: '/messages', url: '/messages', group: 'native' }, // F17: A19, A21
  { name: '/messages/receipts', url: '/messages/receipts', group: 'native' }, // F18: MS-09
  { name: '/safety/mute', url: '/safety/mute', group: 'native' }, // F19: MS-12
  { name: '/settings/messages', url: '/settings/messages', group: 'native' }, // F19: ST-06
  { name: '/messages/ask', url: '/messages/ask?handle=nobody_here_zz', group: 'native' }, // F17: MS-01
  { name: '/better-man/lookback', url: '/better-man/lookback', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/man-power/terms', url: '/better-man/man-power/terms', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/plans', url: '/better-man/plans', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/plans/new', url: '/better-man/plans/new', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/pros', url: '/better-man/pros', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/tasks/confirm', url: '/better-man/tasks/confirm', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/tasks/offer', url: '/better-man/tasks/offer', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/tools', url: '/better-man/tools', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/tools/is-this-normal', url: '/better-man/tools/is-this-normal', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/welcome', url: '/better-man/welcome', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/bookings', url: '/bookings', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/bookings/reminders', url: '/bookings/reminders', group: 'native' }, // F21
  { name: '/bookings/after', url: '/bookings/after', group: 'native' },
  { name: '/bookings/questions', url: '/bookings/questions', group: 'native' },
  { name: '/bookings/share', url: '/bookings/share', group: 'native' },
  { name: '/bookings/change', url: '/bookings/change', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/bookings/confirmation', url: '/bookings/confirmation', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/challenges', url: '/challenges', group: 'native' }, // F9
  { name: '/profile/man-power', url: '/profile/man-power', group: 'native' }, // F9 PF-03
  { name: '/profile/man-power/how', url: '/profile/man-power/how', group: 'native' }, // F9 PF-05
  { name: '/challenges/leaderboard', url: '/challenges/leaderboard', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/challenges/new', url: '/challenges/new', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/challenges/scoring', url: '/challenges/scoring', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/challenges/walkthrough', url: '/challenges/walkthrough', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/crews', url: '/crews', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/crews/browse', url: '/crews/browse', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/crews/charter', url: '/crews/charter', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/crews/first', url: '/crews/first', group: 'native' }, // F8 ON-15
  { name: '/crews/join', url: '/crews/join', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/crews/start', url: '/crews/start', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/events', url: '/events', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/events/linkups', url: '/events/linkups', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/events/linkups/new', url: '/events/linkups/new', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/firesides/request', url: '/firesides/request', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/firesides/ritual', url: '/firesides/ritual', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/firesides/rules', url: '/firesides/rules', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/firesides/timeout', url: '/firesides/timeout', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/for-family', url: '/for-family', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/goodbye', url: '/goodbye', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/lock/pin', url: '/lock/pin', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/lock/unlock', url: '/lock/unlock', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/majita/map', url: '/majita/map', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/majita/new-brothers', url: '/majita/new-brothers', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/majita/week/check-ins', url: '/majita/week/check-ins', group: 'native' }, // F46
  { name: '/majita/week', url: '/majita/week', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/messages/notices', url: '/messages/notices', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/messages/notices/decision', url: '/messages/notices/decision', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/messages/why', url: '/messages/why', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/partners', url: '/partners', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/pass-it-down', url: '/pass-it-down', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/posts/held', url: '/posts/held', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/posts/report', url: '/posts/report', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/banned', url: '/banned', group: 'native' }, // F200
  { name: '/profile/avatar', url: '/profile/avatar', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/profile/awards', url: '/profile/awards', group: 'native' }, // F47
  { name: '/profile/awards/vote', url: '/profile/awards/vote', group: 'native' }, // F55: BM-27 and BM-28
  { name: '/settings/sponsor-code', url: '/settings/sponsor-code', group: 'native' }, // F65: ST-20
  { name: '/settings/dead-zone', url: '/settings/dead-zone', group: 'native' }, // F66: ST-17
  { name: '/profile/days', url: '/profile/days', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/profile/milestones', url: '/profile/milestones', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/profile/preview', url: '/profile/preview', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/rally/confirm', url: '/rally/confirm', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/rally/request', url: '/rally/request', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/recover/cant-get-in', url: '/recover/cant-get-in', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/safety/block', url: '/safety/block', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/session-expired', url: '/session-expired', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/profile/pros', url: '/profile/pros', group: 'native' }, // G28 (route with no id)
  { name: '/settings/area', url: '/settings/area', group: 'native' }, // G28 (route with no id)
  { name: '/profile/aims', url: '/profile/aims', group: 'native' }, // F172, N98
  { name: '/profile/edit', url: '/profile/edit', group: 'native' }, // G36
  { name: '/privacy/research', url: '/privacy/research', group: 'native' }, // F270, ST-10
  { name: '/privacy/research/helped', url: '/privacy/research/helped', group: 'native' }, // F272, ST-14
  { name: '/privacy/receipts', url: '/privacy/receipts', group: 'native' }, // F35
  { name: '/privacy/details', url: '/privacy/details', group: 'native' }, // F155, ST-18
  { name: '/bookings/details', url: '/bookings/details', group: 'native' }, // F155, N28 (no id)
  { name: '/privacy/receipts/1', url: '/privacy/receipts/1', group: 'native' }, // F35
  { name: '/settings/contact', url: '/settings/contact', group: 'native' }, // F38
  { name: '/settings/phone-mode/mix', url: '/settings/phone-mode/mix', group: 'native' }, // F44
  { name: '/settings/waiting', url: '/settings/waiting', group: 'native' }, // F43
  { name: '/settings/devices', url: '/settings/devices', group: 'native' }, // F41
  { name: '/settings/keep-account', url: '/settings/keep-account', group: 'native' }, // F34
  { name: '/settings/shared-phone', url: '/settings/shared-phone', group: 'native' }, // G36
  { name: '/settings/low-battery', url: '/settings/low-battery', group: 'native' }, // G36
  { name: '/better-man/downloads', url: '/better-man/downloads', group: 'native' }, // G36
  { name: '/public/faq', url: '/public/faq', group: 'native' }, // G44
  { name: '/public/glossary', url: '/public/glossary', group: 'native' }, // G44
  { name: '/public/guidelines', url: '/public/guidelines', group: 'native' }, // G44
  { name: '/avatar/pick', url: '/avatar/pick', group: 'native' }, // G44
  { name: '/messages/notifications-ask', url: '/messages/notifications-ask', group: 'native' }, // G44
  { name: '/welcome/customise', url: '/welcome/customise', group: 'native' }, // G45
  { name: '/welcome/privacy', url: '/welcome/privacy', group: 'native' }, // L1103, ON-09
  { name: '/avatar/making', url: '/avatar/making', group: 'native' }, // G49
  { name: '/avatar/do-over', url: '/avatar/do-over', group: 'native' }, // G49
  { name: '/avatar/do-over/vote', url: '/avatar/do-over/vote', group: 'native' }, // G49
  { name: '/avatar/do-over/result', url: '/avatar/do-over/result', group: 'native' }, // G49
  { name: '/bookings/sessions', url: '/bookings/sessions', group: 'native' }, // G51
  { name: '/bookings/session', url: '/bookings/session', group: 'native' }, // G51
  { name: '/bookings/share-details', url: '/bookings/share-details', group: 'native' }, // G51
  { name: '/bookings/refer', url: '/bookings/refer', group: 'native' }, // G51
  { name: '/messages/lock-preview', url: '/messages/lock-preview', group: 'native' }, // G36
  { name: '/settings/notifications', url: '/settings/notifications', group: 'native' }, // G34
  { name: '/settings/reminders', url: '/settings/reminders', group: 'native' }, // F392
  { name: '/settings/icon', url: '/settings/icon', group: 'native' }, // F396
  { name: '/settings/icon/plain', url: '/settings/icon/plain', group: 'native' }, // F396
  { name: '/settings/backup', url: '/settings/backup', group: 'native' }, // G34
  { name: '/welcome/ready', url: '/welcome/ready', group: 'native' }, // G34
  { name: '/messages/[id]/info', url: '/messages/00000000-0000-4000-8000-000000000000/info', group: 'native' }, // G34
  { name: '/settings/blocked', url: '/settings/blocked', group: 'native' }, // G28 (route with no id)
  { name: '/settings/blocked/unblock', url: '/settings/blocked/unblock', group: 'native' }, // G28 (route with no id)
  { name: '/settings/about', url: '/settings/about', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/settings/download-data', url: '/settings/download-data', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/settings/language', url: '/settings/language', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/settings/phone-mode', url: '/settings/phone-mode', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/grootman/requests', url: '/grootman/requests', group: 'native' }, // F144: GM-19
  { name: '/safety-plan', url: '/safety-plan', group: 'native' }, // F152: N24, HP-19
  { name: '/grootman/choose', url: '/grootman/choose', group: 'native' }, // F441: GM-45, his side
  { name: '/grootman/ask', url: '/grootman/ask', group: 'native' }, // F149: A25, asking
  { name: '/grootman/match', url: '/grootman/match', group: 'native' }, // F149: GM-10
  { name: '/grootman/rules', url: '/grootman/rules', group: 'native' }, // F158: GM-27
  { name: '/grootman/record', url: '/grootman/record', group: 'native' }, // F158: GM-31
  { name: '/grootman/flexes', url: '/grootman/flexes', group: 'native' }, // F439: X-41, shut to him here
  { name: '/grootman/choices', url: '/grootman/choices', group: 'native' }, // F404: X-36
  { name: '/grootman/comfort', url: '/grootman/comfort', group: 'native' }, // F404: X-37
  { name: '/grootman/pay', url: '/grootman/pay', group: 'native' }, // F365: GM-29
  { name: '/grootman/step-back', url: '/grootman/step-back', group: 'native' }, // F151: GM-35
  { name: '/grootman/warning', url: '/grootman/warning', group: 'native' }, // F438: GM-33, shut to him here
  { name: '/grootman/second-look', url: '/grootman/second-look', group: 'native' }, // F434: GM-33, shut to him here
  { name: '/grootman/huddle', url: '/grootman/huddle', group: 'native' }, // F203: GM-48, shut to him here
  { name: '/grootman/awards', url: '/grootman/awards', group: 'native' }, // F252: GM-28
  { name: '/grootman/crews', url: '/grootman/crews', group: 'native' }, // F201: GM-15
  { name: '/grootman/heavy', url: '/grootman/heavy', group: 'native' }, // F241: GM-26
  { name: '/grootman/break', url: '/grootman/break', group: 'native' }, // F148: GM-34
  { name: '/cosign', url: '/cosign', group: 'native' }, // F12: Plans to back (N117)
  { name: '/shoutouts', url: '/shoutouts', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/shoutouts/new', url: '/shoutouts/new', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/system/maintenance', url: '/system/maintenance', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/system/storage-cleared', url: '/system/storage-cleared', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/system/update-available', url: '/system/update-available', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/webinars', url: '/webinars', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/about', url: '/welcome/about', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/access', url: '/welcome/access', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/age', url: '/welcome/age', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/card', url: '/welcome/card', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/install', url: '/welcome/install', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/install/iphone', url: '/welcome/install/iphone', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/no-signal', url: '/welcome/no-signal', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/someone-else', url: '/welcome/someone-else', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/story', url: '/welcome/story', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/tour', url: '/welcome/tour', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/under-18', url: '/welcome/under-18', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/welcome/walkout', url: '/welcome/walkout', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/wins', url: '/wins', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/wins/new', url: '/wins/new', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/better-man/courses/awards', url: '/better-man/courses/awards', group: 'native' }, // G58
  { name: '/settings/dead-zone', url: '/settings/dead-zone', group: 'native' }, // G58
  { name: '/welcome/invite', url: '/welcome/invite', group: 'native' }, // G58
  { name: '/grootman/become', url: '/grootman/become', group: 'native' }, // G59
  { name: '/grootman/demo', url: '/grootman/demo', group: 'native' }, // G65
  { name: '/demo', url: '/demo', group: 'native' }, // G65
  { name: '/grootman/crews', url: '/grootman/crews', group: 'native' }, // G59
  { name: '/grootman/request', url: '/grootman/request', group: 'native' }, // G59
  { name: '/grootman/support', url: '/grootman/support', group: 'native' }, // G59
  { name: '/grootman/tasks', url: '/grootman/tasks', group: 'native' }, // G59
  { name: '/grootman/training', url: '/grootman/training', group: 'native' }, // G59
  { name: '/worried', url: '/worried', group: 'native' }, // Gemini screens review 19 Dec (route with no id)
  { name: '/bookings/handover (signed out)', url: '/bookings/handover', group: 'native' }, // F357
  { name: '/pros/[handle] (not there)', url: '/pros/nobody_here', group: 'native' }, // F386, N110
  { name: '/bookings/sessions (signed out)', url: '/bookings/sessions', group: 'native' }, // F384, HP-24, HP-25
  { name: '/bookings/notes (signed out)', url: '/bookings/notes', group: 'native' }, // F352
  { name: '/journal/send (signed out)', url: '/journal/send', group: 'native' }, // F361, BM-33
  { name: '/better-man/share-tools (signed out)', url: '/better-man/share-tools', group: 'native' }, // F364, BM-41
  { name: '/events/on/[id]/ask (signed out)', url: '/events/on/00000000-0000-0000-0000-000000000000/ask', group: 'native' }, // F387, BM-16
  { name: '/sponsors/report/[code]', url: '/sponsors/report/synthetic-link', group: 'native' }, // F368, N75: opened by a sponsor, no account
  { name: '/studies/request/[code]', url: '/studies/request/synthetic-link', group: 'native' }, // F271, N76: opened by a researcher, no account
  { name: '/partner/join/[code]', url: '/partner/join/synthetic-link', group: 'native' }, // F268, N123: opened by anybody
  { name: '/staff/join/[code]', url: '/staff/join/synthetic-link', group: 'native' }, // F219, MD-26: opened by anybody
];
/** Visited only once a synthetic expert session exists (needs the database). */
export const STAFF_TARGETS: Target[] = [
  { name: '/expert (claim view, signed in)', url: '/expert', group: 'staff' },
  { name: '/expert/sessions (signed in)', url: '/expert/sessions', group: 'staff' }, // G58
  { name: '/expert/prepare (signed in)', url: '/expert/prepare', group: 'staff' }, // G61
  { name: '/expert/questions (signed in)', url: '/expert/questions', group: 'staff' }, // G61
  { name: '/expert/task (signed in)', url: '/expert/task', group: 'staff' }, // G61
  { name: '/expert/demo (signed in)', url: '/expert/demo', group: 'staff' }, // G65: tests/e2e/demo-pages.spec.ts opens every demo
  { name: '/expert/alerts (signed in)', url: '/expert/alerts', group: 'staff' }, // SG4
  { name: '/expert/questions (signed in)', url: '/expert/questions', group: 'staff' }, // F95, PR-20
  { name: '/expert/welcome (signed in)', url: '/expert/welcome', group: 'staff' }, // F176, N107
  { name: '/expert/journal (signed in)', url: '/expert/journal', group: 'staff' }, // F361, PR-48
  { name: '/expert/tool-use (signed in)', url: '/expert/tool-use', group: 'staff' }, // F364, PR-52
  { name: '/expert/tasks (signed in)', url: '/expert/tasks', group: 'staff' }, // F360, PR-50
  { name: '/expert/notes (signed in)', url: '/expert/notes', group: 'staff' }, // F352, PR-26
  { name: '/expert/pay (signed in)', url: '/expert/pay', group: 'staff' }, // F351, N51
  { name: '/expert/profile/name (signed in)', url: '/expert/profile/name', group: 'staff' }, // F346, N49
  { name: '/expert/hours (signed in)', url: '/expert/hours', group: 'staff' }, // F340, N45
  { name: '/expert/profile (signed in)', url: '/expert/profile', group: 'staff' }, // F167, N49
  { name: '/expert/lessons (signed in)', url: '/expert/lessons', group: 'staff' }, // F245, PR-36
  { name: '/expert/handover (signed in)', url: '/expert/handover', group: 'staff' }, // F182, PR-46
  { name: '/expert/pause (signed in)', url: '/expert/pause', group: 'staff' }, // F166, PR-45
  { name: '/admin/health (signed in)', url: '/admin/health', group: 'staff' }, // F225, N67
  { name: '/expert/edits (signed in)', url: '/expert/edits', group: 'staff' }, // F227, PR-31, PR-32
  { name: '/staff/look-again (signed in)', url: '/staff/look-again', group: 'staff' }, // F228, N57
  { name: '/admin/clinical (signed in)', url: '/admin/clinical', group: 'staff' }, // F229, N71
  { name: '/admin/maintenance (signed in)', url: '/admin/maintenance', group: 'staff' }, // F444, N84
  { name: '/admin/power-cuts (signed in)', url: '/admin/power-cuts', group: 'staff' }, // F243, AD-15
  { name: '/admin/demo (signed in)', url: '/admin/demo', group: 'staff' }, // F244, AD-16
  { name: '/expert/rallies (signed in)', url: '/expert/rallies', group: 'staff' }, // F261, PR-40
  { name: '/expert/supervision (signed in)', url: '/expert/supervision', group: 'staff' }, // F267, N48
  { name: '/expert/supervision/lead (signed in)', url: '/expert/supervision/lead', group: 'staff' }, // F267, N48
  { name: '/admin/supervision (signed in)', url: '/admin/supervision', group: 'staff' }, // F267, N48
  { name: '/expert/talks/[id] (not there)', url: '/expert/talks/00000000-0000-0000-0000-000000000000', group: 'staff' }, // F387, PR-39
  { name: '/expert/talks (signed in)', url: '/expert/talks', group: 'staff' }, // F246, PR-39
  { name: '/admin/talks (signed in)', url: '/admin/talks', group: 'staff' }, // F246, PR-39
  { name: '/expert/thanks (signed in)', url: '/expert/thanks', group: 'staff' }, // F247, PR-44
  { name: '/expert/check-in (signed in)', url: '/expert/check-in', group: 'staff' }, // F358, PR-44
  { name: '/admin/sessions/check-in (signed in)', url: '/admin/sessions/check-in', group: 'staff' }, // F358, PR-44
  { name: '/admin/thanks (signed in)', url: '/admin/thanks', group: 'staff' }, // F247, PR-44
  { name: '/expert/registration (signed in)', url: '/expert/registration', group: 'staff' }, // F253, PR-05
  { name: '/expert/lessons/from-paper (signed in)', url: '/expert/lessons/from-paper', group: 'staff' }, // F249, PR-38
  { name: '/admin/lessons/partner (signed in)', url: '/admin/lessons/partner', group: 'staff' }, // F251, CP-04
  { name: '/admin/studies (signed in)', url: '/admin/studies', group: 'staff' }, // F270, RS-02
  { name: '/admin/partners (signed in)', url: '/admin/partners', group: 'staff' }, // F268, CP-01, CP-02
  { name: '/admin/lessons (signed in)', url: '/admin/lessons', group: 'staff' }, // F245, AD-10
  { name: '/admin/rota (signed in)', url: '/admin/rota', group: 'staff' }, // F238, N66
  { name: '/staff/rota (signed in)', url: '/staff/rota', group: 'staff' }, // F238
  { name: '/admin/rights (signed in)', url: '/admin/rights', group: 'staff' }, // F239, N65
  { name: '/admin/incidents/breach (signed in)', url: '/admin/incidents/breach', group: 'staff' }, // F240, N64
  { name: '/admin/incidents (signed in)', url: '/admin/incidents', group: 'staff' }, // F237, N63
  { name: '/admin/sponsors/report (signed in)', url: '/admin/sponsors/report', group: 'staff' }, // F368, SP-05
  { name: '/admin/studies/consent (signed in)', url: '/admin/studies/consent', group: 'staff' }, // F371, RS-05
  { name: '/admin/research (signed in)', url: '/admin/research', group: 'staff' }, // F376, RS-01
  { name: '/admin/content (signed in)', url: '/admin/content', group: 'staff' }, // F373, N70
  { name: '/admin/releases (signed in)', url: '/admin/releases', group: 'staff' }, // F366, N68
  { name: '/admin/transparency (signed in)', url: '/admin/transparency', group: 'staff' }, // F230, N69
  { name: '/staff/comfort (signed in)', url: '/staff/comfort', group: 'staff' }, // F224, X-37
  { name: '/staff/choices (signed in)', url: '/staff/choices', group: 'staff' }, // F223, MD-02
  { name: '/admin/pilot (signed in)', url: '/admin/pilot', group: 'staff' }, // F223
  { name: '/staff/status (signed in)', url: '/staff/status', group: 'staff' }, // F220, PR-06
  { name: '/admin/invites (signed in)', url: '/admin/invites', group: 'staff' }, // F219, MD-26
  { name: '/expert/referrals (signed in)', url: '/expert/referrals', group: 'staff' }, // F222, PR-33, PR-34
  { name: '/expert/reports (signed in)', url: '/expert/reports', group: 'staff' }, // F218, PR-54
  { name: '/expert/breaks (signed in)', url: '/expert/breaks', group: 'staff' }, // F209, PR-43
  { name: '/staff/watch (signed in)', url: '/staff/watch', group: 'staff' }, // F165, MD-21
  { name: '/staff/record (signed in)', url: '/staff/record', group: 'staff' }, // F164, PR-42 and MD-22
  { name: '/expert/bookings (signed in)', url: '/expert/bookings', group: 'staff' }, // F163, N46
  { name: '/review (asks why, signed in)', url: '/review', group: 'staff' },
  { name: '/review (queue, signed in)', url: '/review?why=accessibility%20audit', group: 'staff' },
  { name: '/mfa/enrol (enrolled; add a passkey)', url: '/mfa/enrol', group: 'staff' } // L74
];

/** The enforcement queue (M6) and the verification queue (M3) — visited signed in as the seeded demo moderator (SEED_MOD_PASSPHRASE, CI only). */
export const MODERATOR_TARGETS: Target[] = [
  { name: '/staff/guide (signed in)', url: '/staff/guide', group: 'staff' }, // F170, MD-19
  { name: '/staff/practice (signed in)', url: '/staff/practice', group: 'staff' }, // F170, MD-20
  { name: '/staff/ended (signed in)', url: '/staff/ended', group: 'staff' }, // F183, MD-25
  { name: '/staff/notice (signed in)', url: '/staff/notice', group: 'staff' }, // F180, MD-01
  { name: '/staff/flexes (signed in)', url: '/staff/flexes', group: 'staff' }, // F439, X-41: to his choices until he joins
  { name: '/staff/shift (signed in)', url: '/staff/shift', group: 'staff' }, // F168, MD-03
  { name: '/moderate (asks why, signed in)', url: '/moderate', group: 'staff' },
  { name: '/moderate (queue, signed in)', url: '/moderate?why=accessibility%20audit', group: 'staff' },
  { name: '/moderate/demo (signed in)', url: '/moderate/demo', group: 'staff' }, // G65
  { name: '/moderate/bans (signed in)', url: '/moderate/bans', group: 'staff' }, // F200, MD-10
  { name: '/moderate/held (signed in)', url: '/moderate/held?why=accessibility%20audit', group: 'staff' }, // F196, MD-07
  { name: '/moderate/burst (signed in)', url: '/moderate/burst?why=accessibility%20audit', group: 'staff' }, // F207, MD-27
  { name: '/moderate/decisions (asks why, signed in)', url: '/moderate/decisions', group: 'staff' }, // GH2
  { name: '/moderate/decisions (log, signed in)', url: '/moderate/decisions?why=accessibility%20audit', group: 'staff' }, // GH2
  { name: '/verify/names (signed in)', url: '/verify/names', group: 'staff' }, // F346, N49
  { name: '/verify (asks why, signed in)', url: '/verify', group: 'staff' },
  { name: '/verify (queue, signed in)', url: '/verify?why=accessibility%20audit', group: 'staff' },
  { name: '/moderate/edits (signed in)', url: '/moderate/edits?why=a%20synthetic%20check', group: 'staff' }, // F227, MD-16
  { name: '/moderate/questions (signed in)', url: '/moderate/questions?why=a%20synthetic%20check', group: 'staff' }, // F387, MD-28
];
/** L351/L352: the admin pages — visited signed in as a synthetic admin (signInAsSyntheticAdmin; needs the database). */
export const ADMIN_TARGETS: Target[] = [
  { name: '/admin/break-glass (signed in)', url: '/admin/break-glass', group: 'staff' }, // F192, AD-04
  { name: '/admin/approvals (signed in)', url: '/admin/approvals', group: 'staff' }, // F188, AD-02
  { name: '/expert/tour (signed in)', url: '/expert/tour', group: 'staff' }, // F235, X-39
  { name: '/expert/agreement (signed in)', url: '/expert/agreement', group: 'staff' }, // F233, N42
  { name: '/expert/notice (signed in)', url: '/expert/notice', group: 'staff' }, // F232, PR-01
  { name: '/expert/check (signed in)', url: '/expert/check', group: 'staff' }, // F195, PR-03, PR-04
  { name: '/staff/goodbye (signed in)', url: '/staff/goodbye', group: 'staff' }, // F190, PR-45
  { name: '/admin/settings (signed in)', url: '/admin/settings', group: 'staff' }, // F213, AD-14
  { name: '/admin/man-power (signed in)', url: '/admin/man-power', group: 'staff' }, // F213, AD-13
  { name: '/admin/roles (signed in)', url: '/admin/roles', group: 'staff' }, // F187, AD-01
  { name: '/admin/grootmen/settings (signed in)', url: '/admin/grootmen/settings', group: 'staff' }, // F204, GM-46
  { name: '/admin/grootmen/places (signed in)', url: '/admin/grootmen/places', group: 'staff' }, // F382, GM-41
  { name: '/admin/grootmen/support (signed in)', url: '/admin/grootmen/support', group: 'staff' }, // F175, GM-43
  { name: '/admin/log (signed in)', url: '/admin/log', group: 'staff' }, // F177, AD-07
  { name: '/admin/events (signed in)', url: '/admin/events', group: 'staff' }, // F173, N12
  { name: '/admin/access (signed in)', url: '/admin/access', group: 'staff' }, // F171, AD-03
  { name: '/admin/chain (signed in)', url: '/admin/chain', group: 'staff' },
  { name: '/admin/decrypt (signed in)', url: '/admin/decrypt', group: 'staff' },
  { name: '/admin/security (signed in)', url: '/admin/security', group: 'staff' },
  { name: '/admin/security/verify (signed in)', url: '/admin/security/verify', group: 'staff' }, // L370
  { name: '/admin/fund (signed in)', url: '/admin/fund', group: 'staff' }, // F15: AD-17
  { name: '/admin/awards (signed in)', url: '/admin/awards', group: 'staff' }, // F55
  { name: '/admin/sponsors (signed in)', url: '/admin/sponsors', group: 'staff' }, // F65
  { name: '/admin/contact (signed in)', url: '/admin/contact', group: 'staff' }, // F38
  { name: '/admin/invites (signed in)', url: '/admin/invites', group: 'staff' }, // L1114
  { name: '/admin/goodbyes (signed in)', url: '/admin/goodbyes', group: 'staff' }, // F34
  { name: '/admin/grootmen (signed in)', url: '/admin/grootmen', group: 'staff' }, // F148
  { name: '/admin/sessions (signed in)', url: '/admin/sessions', group: 'staff' }, // F21
  { name: '/expert/alerts (admin, signed in)', url: '/expert/alerts', group: 'staff' }, // SG4
  { name: '/admin/demos (signed in)', url: '/admin/demos', group: 'staff' }, // G65
  { name: '/admin (signed in)', url: '/admin', group: 'staff' } // L432: admin home
];
/**
 * L77: submit a plain (non-enhanced) form and wait for the NEW page it leads to. Two earlier waits raced:
 * `waitForLoadState('load')` resolves at once on the page that is already loaded (WebKit moved on before
 * the POST landed), and 'framenavigated' also fires for SvelteKit's same-document history update during
 * hydration (seen on /signin and /mfa), so it could resolve before the form had even been sent. The page's
 * 'load' event fires only for a new document — the POST's response page, or wherever it redirects.
 */
export async function submitForm(page: Page, button: Locator): Promise<void> {
  // the page he came to must be done first: its own "load" was taken for the form's, and the form was cut off (Firefox, 28 Dec)
  await button.waitFor(); await page.waitForLoadState();
  const loaded = page.waitForEvent('load', { timeout: 30_000 });
  await button.click();
  await loaded;
}

/**
 * GC14 (CI, WebKit + mobile Safari): the evidence export never gave a download event, and an unlimited wait hid why until the
 * whole test timed out. Bounded, and a failure says what the browser saw: the server's answer, the page, the form.
 */
export async function exportEvidenceFile(page: Page): Promise<string> {
  const seen: string[] = [];
  page.on('response', (r) => { if (r.url().includes('/evidence')) seen.push(`${r.status()} ${r.headers()['content-disposition'] ?? 'no content-disposition'}`); });
  page.on('requestfailed', (r) => { if (r.url().includes('/evidence')) seen.push(`request failed: ${r.failure()?.errorText}`); });
  const valid = await page.locator('form[action="/admin/security/evidence"]').evaluate((f) => (f as HTMLFormElement).checkValidity());
  const dl = page.waitForEvent('download', { timeout: 30_000 }).catch(() => null);
  await page.getByRole('button', { name: 'Export the evidence file' }).click();
  const got = await dl;
  if (!got) throw new Error(`no download in 30 s. form valid: ${valid}; server: ${seen.join(' | ') || 'no answer seen'}; page: ${page.url()}`);
  return (await got.path())!;
}

/**
 * GC15 (CI, WebKit: /access shows the defaults on its second load, cause unknown, no WebKit here): run a check and, if it
 * fails, say what the page itself reported. Changes nothing about what must hold.
 */
export function watchPage(page: Page): (check: () => Promise<void>) => Promise<void> {
  const seen: string[] = [];
  page.on('pageerror', (e) => seen.push(`page error: ${e.message} ${(e.stack ?? '').split('\n')[0]}`));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') seen.push(`console ${m.type()}: ${m.text()}`); });
  page.on('requestfailed', (r) => seen.push(`request failed: ${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) seen.push(`answer ${r.status()}: ${r.url()}`); });
  page.on('dialog', (d) => { seen.push(`the browser asked: ${d.message().slice(0, 80)}`); void d.dismiss().catch(() => {}); }); // as Playwright does by itself; now it is on record
  return async (check) => {
    try { await check(); } catch (e) {
      const state = await page.evaluate(() => ({ last: (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).slice(-6).map((e) => `${e.name.split('/').pop()} ${e.responseStatus} ${e.transferSize}`), kept: Object.keys(localStorage).filter((k) => k.startsWith('mcsa.')).map((k) => `${k}=${localStorage.getItem(k)}`), html: document.documentElement.cloneNode(false) instanceof HTMLElement ? (document.documentElement.cloneNode(false) as HTMLElement).outerHTML : '', scripts: performance.getEntriesByType('resource').filter((r) => r.name.includes('/_app/')).length })).catch((x) => String(x));
      throw new Error(`${(e as Error).message}\nTHE PAGE: ${JSON.stringify(state)}\nSEEN: ${seen.slice(-15).join('\n') || 'nothing logged'}`);
    }
  };
}

/**
 * L77: the 30-second step each TOTP secret last spent, in this worker. The server refuses a code from a step
 * it already accepted (replay protection) and COUNTS the refusal toward the account's lockout (6 in 5 min) —
 * so typing a known-spent code is not a harmless retry: in a run that signs the demo moderator in many times
 * it locked him out and turned staff tests into skips. Wait for a fresh step instead of spending a failure.
 */
const spentStep = new Map<string, number>();
/**
 * J5: `spentStep` is per worker, but the seeded demo staff share ONE secret across every worker. Two workers typing a
 * code from the same 30-second step made one sign-in fail, and each failure counts toward the account's lockout, so a
 * busy run locked the demo moderator out (seen 29 Nov: a retry was not enough). Steps are now RESERVED across workers in
 * a small file under the OS temp folder, guarded by an atomic mkdir: each caller gets a step nobody else has, and waits
 * for it to start. Keyed by the run id, so one run never reads another's reservations.
 */
const STEP_DIR = path.join(os.tmpdir(), `mcsa-totp-${process.env.E2E_RUN_ID ?? process.ppid}`);
async function reserveStep(secret: string): Promise<number> {
  fs.mkdirSync(STEP_DIR, { recursive: true });
  const file = path.join(STEP_DIR, createHash('sha256').update(secret).digest('hex').slice(0, 16));
  const lock = file + '.lock';
  for (let i = 0; ; i++) {
    try { fs.mkdirSync(lock); break; } catch {
      // a holder that crashed: move the lock aside, then look again at what was MOVED. The age check and the rename are
      // two steps, so the lock moved may already be a new, live one another worker just took: if it is fresh, it is put
      // back (or, if a third lock already stands, left for its owner's own stale check after 10 s). Crash-only path.
      try {
        if (Date.now() - fs.statSync(lock).mtimeMs > 10_000) {
          const aside = `${lock}.${process.pid}.${Date.now()}`;
          fs.renameSync(lock, aside);
          if (Date.now() - fs.statSync(aside).mtimeMs > 10_000) fs.rmdirSync(aside);
          else { try { fs.renameSync(aside, lock); } catch { fs.rmdirSync(aside); } }
        }
      } catch { /* another worker released or cleared it */ }
      if (i > 400) throw new Error('could not reserve a one-time-code step');
      await new Promise((r) => setTimeout(r, 25));
    }
  }
  try {
    const last = Number(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : -1);
    const step = Math.max(Math.floor(Date.now() / 30_000), last + 1, (spentStep.get(secret) ?? -1) + 1);
    // review (J6): never queue silently past a test's time limit. More than three steps ahead means too many sign-ins of
    // one shared account at once: fail by name, so it is not read as an app fault or a mystery timeout.
    if (step - Math.floor(Date.now() / 30_000) > 3) throw new Error('one-time-code queue for the shared demo staff is over 90 s long: too many sign-ins of one account at once (tests/e2e/targets.ts reserveStep)');
    fs.writeFileSync(file, String(step));
    return step;
  } finally { fs.rmdirSync(lock); }
}
async function freshCode(page: Page, secret: string): Promise<string> {
  const step = await reserveStep(secret);
  const wait = step * 30_000 - Date.now();
  if (wait > 0) await page.waitForTimeout(wait + 1_000);
  spentStep.set(secret, step);
  return generate({ secret });
}

/** M3.4: if sign-in stopped at /mfa, type the current code for `secret` (the seeded demo staff use SEED_MFA_SECRET). */
export async function completeMfaIfAsked(page: Page, secret: string | undefined): Promise<void> {
  if (!page.url().includes('/mfa') || !secret) return;
  // a code from another worker or an earlier run can still collide with a step the server saw — so one
  // further try with the next step remains, but no longer as the normal path
  for (let attempt = 0; attempt < 2 && /\/mfa(\?|$)/.test(new URL(page.url()).pathname + new URL(page.url()).search); attempt++) {
    if (attempt > 0) spentStep.set(secret, Math.floor(Date.now() / 30_000));
    await page.locator('input[name="code"]').fill(await freshCode(page, secret));
    await submitForm(page, page.locator('form button').first());
  }
}

/** M3.4: if a staff surface sent the account to /mfa/enrol, enrol with the key the page shows and return the secret. */
export async function enrolMfaIfAsked(page: Page): Promise<string | undefined> {
  if (!page.url().includes('/mfa/enrol')) return undefined;
  const secret = ((await page.locator('[data-mfa-secret]').textContent()) ?? '').replace(/\s+/g, '');
  await page.locator('input[name="code"]').fill(await freshCode(page, secret));
  await submitForm(page, page.locator('form button').first());
  return secret;
}

/**
 * J1: the seeded moderator's second factor is shared by every worker, and the server refuses a code from a 30-second step
 * it has already accepted (spentStep above is per worker). Two workers signing him in inside one step made one sign-in
 * fail, in whichever spec lost the race (a11y, expert-onboarding, journeys: seen 29 Nov once journeys.spec.ts added more
 * staff sign-ins). One more try after the step has passed; a second failure is a real failure.
 */
/** J6: the demo moderator's session, kept per worker, so most tests need no new one-time code at all */
let modCookies: { name: string }[] | null = null;
/** @param opts.fresh J7: always through the real form and the second factor (a test that times or shows that step) */
export async function signInAsDemoModerator(page: Page, opts: { fresh?: boolean } = {}): Promise<boolean> {
  if (modCookies && !opts.fresh) {
    await page.context().addCookies(modCookies as never);
    const me = await (await page.request.get('/api/me')).json().catch(() => null);
    if (me?.signedIn === true && me.role === 'moderator') return true;
    modCookies = null; // signed out or rotated by another test: sign in afresh
    await page.context().clearCookies();
  }
  const ok = await demoModeratorSignInOnce(page);
  if (ok) modCookies = (await page.context().cookies()).filter((c) => c.name === 'mcsa_session');
  return ok;
}
async function demoModeratorSignInOnce(page: Page): Promise<boolean> {
  if (await demoModeratorSignIn(page)) return true;
  if (!process.env.SEED_MOD_PASSPHRASE) return false;
  await page.waitForTimeout(31_000);
  await page.context().clearCookies();
  return demoModeratorSignIn(page);
}
async function demoModeratorSignIn(page: Page): Promise<boolean> {
  const pass = process.env.SEED_MOD_PASSPHRASE;
  if (!pass) return false;
  const health = await (await page.request.get('/api/health')).json();
  if (!health.accounts) return false;
  await page.goto('/signin');
  await page.locator('input[name="handle"]').fill('Mod_demo');
  await page.locator('input[name="passphrase"]').fill(pass);
  await submitForm(page, page.locator('form button').first());
  await completeMfaIfAsked(page, process.env.SEED_MFA_SECRET);
  await enrolMfaIfAsked(page);
  return (await (await page.request.get('/api/me')).json()).signedIn === true;
}

/** Signs up a fresh synthetic expert and has the seeded demo moderator VERIFY it through /verify
 *  (M3.0: a pending expert reaches no staff page), then signs the expert in again (verification
 *  rotates its sessions). Returns false without a database or SEED_MOD_PASSPHRASE. */
export async function signInAsSyntheticExpert(page: Page, opts: { enrolCode?: boolean } = {}): Promise<string | false> {
  const health = await (await page.request.get('/api/health')).json();
  const pass = process.env.SEED_MOD_PASSPHRASE;
  if (!health.accounts || !pass) return false;
  const handle = 'a11y_expert_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const status = await page.evaluate(async (h) => {
    const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] }) });
    if (r.status !== 200) return r.status;
    const words = await (await fetch('/api/expert/notice')).json(); await fetch('/api/expert/notice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ wording: words.wording }) }); // PR-01
    const p = await fetch('/api/expert/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ profession: 'Counsellor', years: '3–5', registration: 'SYNTHETIC 0000', languages: ['English'] }) });
    if (p.status !== 200) return p.status;
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 1, 1, 1, 1, 1, 1, 1]);
    for (const kind of ['certificate', 'id_document', 'proof_of_practice']) {
      const fd = new FormData(); fd.append('kind', kind); fd.append('file', new File([png], kind + '.png', { type: 'image/png' }));
      const u = await fetch('/api/expert/credentials', { method: 'POST', body: fd });
      if (u.status !== 200) return u.status;
    }
    const words42 = /name="wording" value="([0-9a-f]{64})"/.exec(await (await fetch('/expert/agreement')).text())![1]; await fetch('/expert/agreement?/sign', { method: 'POST', body: new URLSearchParams({ wording: words42 }) }); // N42
    const s = await fetch('/api/expert/status', { method: 'POST' });
    return s.status;
  }, handle);
  if (status !== 200) return false;
  // the moderator verifies him in a separate context, then he signs in again
  const modCtx = await page.context().browser()!.newContext();
  const mod = await modCtx.newPage();
  try {
    if (!(await signInAsDemoModerator(mod))) return false;
    await mod.goto('/verify?why=accessibility%20audit%20setup');
    const item = mod.locator('li.item', { hasText: handle });
    // L77: every wait here is bounded, so a hang names its step instead of eating the whole test timeout
    await item.locator('input[name="note"]').fill('a11y audit setup (synthetic)', { timeout: 30_000 });
    await submitForm(mod, item.getByRole('button', { name: /^Verify / }));
    await mod.getByRole('status').waitFor({ timeout: 30_000 });
  } finally {
    await modCtx.close();
  }
  await page.goto('/signin');
  await page.locator('input[name="handle"]').fill(handle);
  await page.locator('input[name="passphrase"]').fill('correct horse battery');
  await submitForm(page, page.locator('form button').first());
  // a freshly verified expert has no second factor: the claim view sends him to enrol first (M3.4)
  await page.goto('/expert');
  if (opts.enrolCode === false) return page.url().includes('/mfa/enrol') ? handle : false; // L74: stop at enrolment (a passkey-only test)
  await enrolMfaIfAsked(page);
  return (await (await page.request.get('/api/me')).json()).signedIn === true ? handle : false;
}

/**
 * L351: an admin, for the admin pages' tests. There is no admin in the demo seed, so a fresh synthetic account is made
 * and given the role directly in the operational store (the test database only; PG_URL_OPERATIONAL from env.sh), then
 * signs in through the real form. A privileged role must enrol a second factor first (M3.4): that is done here too.
 * Returns false without a database.
 */
export async function signInAsSyntheticAdmin(page: Page): Promise<string | false> {
  const url = process.env.PG_URL_OPERATIONAL;
  const health = await (await page.request.get('/api/health')).json();
  if (!health.accounts || !url) return false;
  const handle = 'admin_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const status = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle);
  if (status !== 200) return false;
  const { default: pg } = await import('pg');
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    await c.query(`UPDATE operational.accounts SET role = 'admin' WHERE handle = $1`, [handle]);
    await c.query(`DELETE FROM operational.sessions WHERE account_id = (SELECT id FROM operational.accounts WHERE handle = $1)`, [handle]); // a role change rotates sessions (§2)
  } finally {
    await c.end();
  }
  await page.context().clearCookies();
  await page.goto('/signin');
  await page.locator('input[name="handle"]').fill(handle);
  await page.locator('input[name="passphrase"]').fill('correct horse battery');
  await submitForm(page, page.locator('form button').first());
  await page.goto('/admin/chain');
  await enrolMfaIfAsked(page);
  // signed in, second factor done, and the admin role really reaches an admin page (never a redirect to enrolment)
  const res = await page.goto('/admin/chain');
  return res?.status() === 200 && new URL(page.url()).pathname === '/admin/chain' ? handle : false;
}


/**
 * F85: press a button that may be off-screen. Measured in Firefox (24 Dec, ledger F79): when Playwright scrolls a button into view
 * and presses in the same step, the page can get the finger-up with no finger-down, 25 to 80 ms after the scroll, and nothing is
 * pressed. So the scroll is done first, two frames pass, and then the press. No retry: one press, as a man would.
 */
export async function pressInView(button: Locator): Promise<void> {
  await button.scrollIntoViewIfNeeded();
  await button.evaluate(() => new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))));
  await button.click();
}

/** The app's own light and dark (static/theme-boot.js), on the page he has open. The phone's setting is not used: the app does not
 *  follow it, so `emulateMedia({ colorScheme })` tests light twice (F416). It fails unless the page really turned; a page in the look carries the colour on `.lk`. */
export async function turn(page: Page, theme: 'light' | 'dark') {
  await page.evaluate((t) => { if (t === 'dark') document.documentElement.setAttribute('data-theme', 'dark'); else document.documentElement.removeAttribute('data-theme'); }, theme);
  await page.waitForFunction((t) => (Number(getComputedStyle(document.querySelector('.lk') ?? document.documentElement).backgroundColor.match(/\d+/)?.[0]) < 100 ? 'dark' : 'light') === t, theme, { timeout: 5000 });
}
