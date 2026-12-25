// Batch 06, part 2 (N8, MJ-10..MJ-16, N9, N96): pure domain logic and boundary validation.
// Enforces two-queue separation (worry NEVER enters enforcement), author-consent-first Rally,
// zero-ranking Wins wall, and deterministic heavy-words pre-sort (no AI).
import cfg from '../../config/posts-rally-wins.v0.json';

export const POSTS_RALLY_WINS = cfg;

const VALID_REPORT_CATS = new Set(cfg.n9.categories.map((c) => c.id));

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
