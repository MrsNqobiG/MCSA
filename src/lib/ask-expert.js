// HP-20..HP-23 Ask an expert: pure rules (first drafted by Gemini, batch 02 part 1; reviewed 19 Dec 2026).
// Up to config.maxOpenQuestions open at once, each to a different type of professional; an optional "prefer a man"
// filter; a council-named badge. Both rules are ⟦NEEDS-SOURCE⟧ (config status). No AI reads or sorts a question.
// NOT CONNECTED: there is no server route for questions yet, so the screens run on the synthetic DEMO_* data only.
import cfg from '../../config/ask-expert-screens.v0.json';

/**
 * @typedef {'GP' | 'Psychologist' | 'Psychiatrist' | 'Social worker'} ProType
 * @typedef {'HPCSA' | 'SACSSP'} ProCouncil
 * @typedef {{
 *   id: string,
 *   name: string,
 *   proType: ProType,
 *   council: ProCouncil,
 *   gender: 'man' | 'woman' | 'unspecified',
 *   hoursLabel: string
 * }} VerifiedProOption
 * @typedef {{
 *   id: string,
 *   proId: string,
 *   proName: string,
 *   proType: ProType,
 *   council: ProCouncil,
 *   question: string,
 *   answer: string | null,
 *   status: 'waiting' | 'answered' | 'withdrawn',
 *   askedAt: string,
 *   answeredAt: string | null
 * }} ExpertQuestionRecord
 */

export const ASK_EXPERT_CONFIG = cfg;
export const MAX_OPEN_QUESTIONS = cfg.maxOpenQuestions;
/** @type {readonly ProType[]} */
export const PRO_TYPES = /** @type {ProType[]} */ (cfg.proTypes);

/**
 * Format the council-named verified badge (HPCSA for health professions, SACSSP for social workers).
 * @param {{ proType: ProType, council?: ProCouncil }} pro
 * @returns {string}
 */
export function verifiedCouncilBadge(pro) {
  const council = pro.council ?? (pro.proType === 'Social worker' ? 'SACSSP' : 'HPCSA');
  return `Verified (${council})`;
}

/**
 * Filter verified pros for HP-20 by the optional "I'd prefer a man" filter.
 * Never used on crisis screens.
 * @param {readonly VerifiedProOption[]} pros
 * @param {{ preferMan?: boolean }} opts
 * @returns {{ pros: VerifiedProOption[], showsWaitNote: boolean }}
 */
export function filterVerifiedPros(pros, { preferMan = false } = {}) {
  if (!preferMan) return { pros: [...(pros ?? [])], showsWaitNote: false };
  return {
    pros: (pros ?? []).filter((p) => p.gender === 'man'),
    showsWaitNote: true
  };
}

/**
 * Pick the default pro id: the last-seen pro if still available, else the first option.
 * @param {readonly VerifiedProOption[]} pros
 * @param {string | null | undefined} lastProId
 * @returns {string}
 */
export function resolveDefaultProId(pros, lastProId) {
  if (lastProId && pros.some((p) => p.id === lastProId)) return lastProId;
  return pros[0]?.id ?? '';
}

/**
 * Validate submitting a new Ask-an-expert question (HP-20).
 * Enforces:
 * - at most maxOpenQuestions open (`status === 'waiting'`) questions at once;
 * - each open question must be to a different pro type (GP, Psychologist, Psychiatrist, Social worker);
 * - once answered, the man can ask that pro type again;
 * - bounded plain text (1..maxQuestionLength chars).
 * @param {{
 *   proType: ProType | '' | null | undefined,
 *   question: unknown,
 *   openQuestions: readonly Pick<ExpertQuestionRecord, 'proType' | 'status'>[]
 * }} input
 * @returns {
 *   | { ok: true, proType: ProType, question: string }
 *   | { ok: false, reason: 'invalid_pro_type' | 'empty_question' | 'too_long' | 'cap_reached' | 'duplicate_pro_type' }
 * }
 */
export function validateExpertQuestion({ proType, question, openQuestions }) {
  if (!proType || !PRO_TYPES.includes(proType)) {
    return { ok: false, reason: 'invalid_pro_type' };
  }
  const waiting = (openQuestions ?? []).filter((q) => q.status === 'waiting');
  if (waiting.length >= MAX_OPEN_QUESTIONS) {
    return { ok: false, reason: 'cap_reached' };
  }
  if (waiting.some((q) => q.proType === proType)) {
    return { ok: false, reason: 'duplicate_pro_type' };
  }
  if (typeof question !== 'string') return { ok: false, reason: 'empty_question' };
  const clean = question.trim();
  if (!clean) return { ok: false, reason: 'empty_question' };
  if (clean.length > cfg.maxQuestionLength) return { ok: false, reason: 'too_long' };
  return { ok: true, proType, question: clean };
}

/**
 * Synthetic demo professionals and questions (never real people). Every screen that shows them says DEMO DATA.
 * @type {readonly VerifiedProOption[]}
 */
export const DEMO_PROS = [
  { id: 'pro-gp-1', name: 'Dr Mokoena_demo', proType: 'GP', council: 'HPCSA', gender: 'man', hoursLabel: 'Mon–Fri 08:00–17:00' },
  { id: 'pro-psy-1', name: 'Ms Dlamini_demo', proType: 'Psychologist', council: 'HPCSA', gender: 'woman', hoursLabel: 'Mon–Fri 09:00–16:00' },
  { id: 'pro-psy-2', name: 'Mr Naidoo_demo', proType: 'Psychologist', council: 'HPCSA', gender: 'man', hoursLabel: 'Tue–Sat 09:00–17:00' },
  { id: 'pro-sw-1', name: 'Mr Khumalo_demo', proType: 'Social worker', council: 'SACSSP', gender: 'man', hoursLabel: 'Mon–Fri 08:30–16:30' }
];

/** @type {readonly ExpertQuestionRecord[]} */
export const DEMO_QUESTIONS = [
  {
    id: 'q-demo-1',
    proId: 'pro-psy-2',
    proName: 'Mr Naidoo_demo',
    proType: 'Psychologist',
    council: 'HPCSA',
    question: 'Sleep has been broken for weeks and work stress is piling up. Where do I even start?',
    answer:
      'Demo answer, written for the prototype and not by a professional. A real answer from a verified professional shows here.',
    status: 'answered',
    askedAt: '2026-12-10T10:15:00Z',
    answeredAt: '2026-12-10T15:40:00Z'
  },
  {
    id: 'q-demo-2',
    proId: 'pro-gp-1',
    proName: 'Dr Mokoena_demo',
    proType: 'GP',
    council: 'HPCSA',
    question: 'My chest tightens when I feel overwhelmed at work. Should I see a GP first?',
    answer: null,
    status: 'waiting',
    askedAt: '2026-12-14T09:00:00Z',
    answeredAt: null
  }
];
