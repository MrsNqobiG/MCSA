// Batch 06, part 2 (N8, MJ-10..MJ-16, N9, N96): pure domain logic and boundary validation.
// Enforces two-queue separation (worry NEVER enters enforcement), author-consent-first Rally,
// zero-ranking Wins wall, and deterministic heavy-words pre-sort (no AI).
import cfg from '../../config/posts-rally-wins.v0.json';
import { hasHeavyWordsInText } from './onboarding-part2.js';

/**
 * @typedef {{
 *   id: string,
 *   handle: string,
 *   role: string,
 *   room: string,
 *   at: string,
 *   body: string,
 *   edited: boolean,
 *   repliesLocked: boolean,
 *   replies: readonly { id: string, handle: string, at: string, body: string }[]
 * }} DemoPostRecord
 * @typedef {{
 *   id: string,
 *   handle: string,
 *   topic: string,
 *   at: string,
 *   text: string,
 *   sharedByAuthor: boolean
 * }} WinItem
 */

export const POSTS_RALLY_WINS = cfg;
/** @type {readonly DemoPostRecord[]} */
const DEMO_POSTS = /** @type {DemoPostRecord[]} */ (cfg.n8.demoPosts);
/** @type {readonly WinItem[]} */
export const DEMO_WINS = /** @type {WinItem[]} */ (cfg.n96.demoWins);

const VALID_REPORT_CATS = new Set(cfg.n9.categories.map((c) => c.id));
const VALID_WIN_TOPICS = new Set(cfg.n96.topics);

/**
 * Lookup a synthetic demo post by id (falls back to first demo post when id is 'demo-1').
 * @param {string} id
 * @returns {DemoPostRecord | null}
 */
export function postById(id) {
  return DEMO_POSTS.find((p) => p.id === id) ?? null;
}

/**
 * Validate a post edit or reply at the boundary (MJ-12 / N8).
 * @param {{ body: unknown, maxLen?: number }} input
 */
export function validatePostEdit({ body, maxLen = cfg.maxPostLength }) {
  if (typeof body !== 'string') return { ok: /** @type {const} */ (false), reason: 'empty' };
  const clean = body.trim();
  if (!clean) return { ok: /** @type {const} */ (false), reason: 'empty' };
  if (clean.length > maxLen) return { ok: /** @type {const} */ (false), reason: 'too_long' };
  return {
    ok: /** @type {const} */ (true),
    body: clean,
    edited: true,
    heavyWords: hasHeavyWordsInText(clean)
  };
}

/**
 * N9 Report validation — enforces strict TWO-QUEUE separation:
 * A worry about someone's safety NEVER enters the abuse/enforcement queue; it routes to MJ-14 (/worried).
 * @param {{ category: unknown, note?: unknown }} input
 */
export function validateReportSubmission({ category, note = '' }) {
  const cat = typeof category === 'string' ? category.trim() : '';
  if (cat === 'worried_safety') {
    return {
      ok: /** @type {const} */ (false),
      reason: 'route_to_care_not_enforcement',
      redirectTo: '/worried'
    };
  }
  if (!VALID_REPORT_CATS.has(cat)) {
    return { ok: /** @type {const} */ (false), reason: 'invalid_category', redirectTo: null };
  }
  const cleanNote = typeof note === 'string' ? note.trim().slice(0, cfg.maxNoteLength) : '';
  return {
    ok: /** @type {const} */ (true),
    queue: 'enforcement',
    category: cat,
    note: cleanNote,
    reporterHiddenFromAuthor: true
  };
}

/**
 * MJ-15 Ask for a rally — never allowed on crisis tickets; always waits for author's explicit yes.
 * @param {{ isCrisisTicket?: boolean, note?: unknown }} input
 */
export function validateRallyRequest({ isCrisisTicket = false, note = '' } = {}) {
  if (isCrisisTicket) {
    return { ok: /** @type {const} */ (false), reason: 'not_allowed_on_crisis_ticket' };
  }
  const cleanNote = typeof note === 'string' ? note.trim().slice(0, 240) : '';
  return {
    ok: /** @type {const} */ (true),
    status: 'awaiting_author_yes',
    note: cleanNote,
    heavyWords: hasHeavyWordsInText(cleanNote),
    autoOpened: false
  };
}

/**
 * MJ-16 Rally author consent decision.
 * @param {'yes' | 'no'} decision
 */
export function resolveRallyConsent(decision) {
  if (decision === 'yes') {
    return { active: true, silent: false, canCloseAnyTime: true, showsPublicCount: false };
  }
  return { active: false, silent: true, canCloseAnyTime: true, showsPublicCount: false };
}

/**
 * N96 Wins wall filter: boundary-validates topic (<=64 chars, allowlisted), excludes unshared items,
 * never ranks by reactions, and awards zero extra Man Power.
 * @param {readonly WinItem[]} wins
 * @param {{ topic?: unknown }} [opts]
 */
export function filterWinsWall(wins, { topic = 'All' } = {}) {
  const raw = typeof topic === 'string' ? topic.trim().slice(0, 64) : 'All';
  const cleanTopic = VALID_WIN_TOPICS.has(raw) ? raw : 'All';
  const sharedOnly = (wins ?? []).filter((w) => w && w.sharedByAuthor === true);
  const items =
    cleanTopic === 'All' ? sharedOnly : sharedOnly.filter((w) => w.topic === cleanTopic);

  return {
    topic: cleanTopic,
    hasFilter: cleanTopic !== 'All',
    items,
    ranked: false,
    awardsManPower: false
  };
}
