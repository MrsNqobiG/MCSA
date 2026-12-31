// F330 — how far a man is with joining as a professional. Only the server's own answers count: with none, his screens show no papers,
// no steps and no badge. Loaded with those screens, never with Home. ⟦COPY-UNREVIEWED⟧
const DAY = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', dateStyle: 'medium' });

/** @typedef {{ status: string, submittedAt: string | null, attached: string[] }} Expert */
/** @typedef {{ signedIn: boolean, who?: 'out' | 'down', role?: string, x?: Expert, failed?: boolean, save?: string }} Join */

/**
 * Why his screen can't show yet, or '' when it can.
 * @param {Join | undefined} j @param {'pro2' | 'pro3' | 'expert' | 'session'} screen
 * @returns {'' | 'wait' | 'none' | 'down' | 'other' | 'unverified'}
 */
export function proStop(j, screen) {
  if (!j) return 'wait'; // the page as the server sends it: nobody is known yet
  if (!j.signedIn) return j.who === 'out' ? 'none' : j.who === 'down' ? 'down' : 'wait';
  if (j.x) return (screen === 'expert' || screen === 'session') && j.x.status !== 'verified' ? 'unverified' : '';
  if (j.role && j.role !== 'expert') return 'other';
  return j.failed ? 'down' : 'wait';
}

export const STOP = {
  wait: 'Checking how far you are…',
  none: "You haven't finished joining as a professional, so there is nothing to show here yet.",
  down: "We couldn't check how far you are. Check your signal and try again.",
  other: "This page is for professionals, and this account isn't one.",
  unverified: "A person hasn't verified you yet. This page opens once they have."
};

export const MISS = { who: 'Pick your profession.', years: 'Pick your years of experience.' };

export const SAVE = {
  busy: 'Saving your details…',
  down: "Your details didn't save. Check your signal and press Continue again.",
  first: 'Fill in your details here first. Then you can send your papers.',
  no: "Your details didn't save. Try again in a little while.",
  other: "This account isn't a professional's, so nothing was saved."
};

/** The heading and the four steps of "Verification status", from what the server holds. @param {Expert} x */
export function proSteps(x) {
  const decided = x.status === 'verified' || x.status === 'declined', sent = !!x.submittedAt || decided;
  const step = (/** @type {string} */ title, /** @type {string} */ sub, /** @type {boolean} */ done, now = false) => ({
    title, sub, dot: done ? 'var(--t-text)' : 'var(--t-surface)', ring: done || now ? 'var(--t-text)' : 'var(--t-wash)', fg: done || now ? 'var(--t-text)' : 'var(--t-muted)',
    lineH: title === 'Decision' ? '0px' : '30px', lineC: done ? 'var(--t-text)' : 'var(--t-wash)'
  });
  return {
    head: x.status === 'verified' ? 'Verified' : x.status === 'declined' ? 'Not approved' : sent ? 'Under review' : 'Not sent yet',
    steps: [
      step(sent ? 'Documents received' : 'Your documents', !sent ? `${x.attached.length} of 3 attached. Not sent yet.` : x.submittedAt ? DAY.format(new Date(x.submittedAt)) : '', sent, !sent),
      step('Under review', decided ? 'Done' : 'A person reads your file', decided, sent),
      // nothing on the server says the council was phoned, for a yes or a no: named while it is still to come, and not claimed after
      ...(decided ? [] : [step('Registration check', 'We phone the council, not a website', false)]),
      step('Decision', x.status === 'verified' ? 'You are verified' : x.status === 'declined' ? 'You were not approved' : 'Within five working days', decided)
    ]
  };
}
