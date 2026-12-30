/**
 * J1 (Dec 1 journeys) — "Your places": the pages a signed-in account can really open, as one list the server decides.
 * Before this the app linked to none of /tools, /journal, /goals, /firesides, /grootman or /admin: each worked only if
 * he typed the address, so no role's journey ran end to end. A door is a LINK, never access: every page behind one
 * checks the session and the role itself (deny by default, authz.ts), so a door shown wrongly opens nothing.
 * /help is not a door: help is on every screen already and is never listed, gated or ordered by anything here.
 * Words: ⟦COPY-UNREVIEWED⟧, plain.
 */
export interface Door { href: string; title: string; what: string }
type Who = { role: string; expertStatus: string };

const MAN: Door[] = [
  { href: '/tools', title: 'Tools', what: 'Short exercises you can do on your own.' },
  { href: '/journal', title: 'Journal', what: 'Private. Kept on this phone only.' },
  { href: '/safety-plan', title: 'My safety plan', what: 'For a hard day. Private, on this phone only.' },
  { href: '/goals', title: 'Goals', what: 'One small step a day. Private unless you share one.' },
  { href: '/firesides', title: 'Firesides', what: 'Smaller private rooms you choose to join.' },
  { href: '/welcome/tour', title: 'Show me around', what: 'Five short stops, at your own pace.' }, // F22, ON-30
  { href: '/welcome/install', title: 'Put MCSA on your home screen', what: 'Keep MCSA one tap away on your phone.' } // ON-01, ON-02
];
const WELCOME: Door = { href: '/welcome/card', title: 'Your welcome card', what: 'You see it first. Share it with the majita, or not.' };
const CARE: Door = { href: '/care', title: 'Messages', what: 'Your private messages with MCSA.' }; // M21: never says why, on a phone others may see
const YOUR_MEN: Door = { href: '/grootman', title: 'Your men', what: 'The men you walk beside, and the goals they shared with you.' };
const EXPERT: Door = { href: '/expert', title: 'Expert desk', what: 'Help requests, bookings and on-call.' };
const MODERATE: Door = { href: '/moderate', title: 'Moderator desk', what: 'Reports, rally requests and Fireside requests.' };
const REVIEW: Door = { href: '/review', title: 'Distress queue', what: 'Posts a person must look at. Kept apart from reports.' };
const ADMIN: Door = { href: '/admin', title: 'Admin desk', what: 'Audit chain, decryption monitor, security, expert checks.' };
const DIRECTORY: Door = { href: '/directory', title: 'Find help near you', what: 'Services by province, language and cost.' };

/** @param facts.newCard a new man who has not shared his welcome card yet (F11).
 *  @param facts.care whether he has a message thread of his own (M21)
 *  @param facts.mentors whether an active mentorship names him as the grootman (a grootman is a mentorship row, never a role) */
const PARTNER: Door = { href: '/partner', title: 'My partner page', what: 'What men read about you as a community partner, and your lessons.' }; // F268
export function doorsFor(who: Who, facts: { mentors: boolean; newCard?: boolean; care?: boolean; partner?: boolean }): Door[] {
  const doors: Door[] = [];
  if (who.role === 'member') { if (facts.newCard) doors.push(WELCOME); if (facts.care) doors.push(CARE); doors.push(...MAN); if (facts.mentors) doors.push(YOUR_MEN); if (facts.partner) doors.push(PARTNER); }
  else if (who.role === 'expert') { if (who.expertStatus === 'verified') doors.push(EXPERT, REVIEW); } // a verified expert is a reviewer too (review/+page.server.ts)
  else if (who.role === 'moderator') doors.push(MODERATE, REVIEW);
  else if (who.role === 'admin') doors.push(ADMIN, MODERATE, REVIEW);
  if (facts.mentors && doors.length && who.role !== 'member') doors.push(YOUR_MEN); // F467: a staff role does not part him from the men he walks with
  doors.push(DIRECTORY);
  return doors.map((d) => ({ ...d }));
}
