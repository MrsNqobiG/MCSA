// Better Man, tools and solo challenges (Screens List §3: BM-35..BM-39, N94, N95; Coping Toolkit spec §2, §2b).
// Pure rules; no network call, no AI, nothing decides anything about his safety. Tools earn no Man Power (Δ053).
import cfg from '../../config/better-man-tools.v0.json';
import { dayOf } from './goals.js';

/** @typedef {(typeof cfg.tools)[number]} Tool */
/** @typedef {(typeof cfg.soloChallenges)[number]} SoloChallenge */
/** @typedef {'Yes' | 'A bit' | 'Not really'} HelpRating */

export const BETTER_MAN_TOOLS = cfg;
export const HELP_RATINGS = /** @type {const} */ (['Yes', 'A bit', 'Not really']);
export const TOOL_MINUTES = /** @type {const} */ ([1, 2, 5]); // BM-36: 2 by default (Δ058)

/** These tools end in something to do, so the page offers to make it a Plan (Coping Toolkit spec §3). @param {string} id */
export const makesPlan = (id) => ['plan-one-thing', 'move-body', 'problem-solving', 'woop'].includes(id);

/** @param {unknown} id @returns {Tool | null} */
export function toolById(id) {
  return cfg.tools.find((t) => t.id === id) ?? null;
}

/** The tool's own page: the breathing tools use the existing calm shell (/tools/…); the rest a step card here. @param {Tool} t */
export function toolHref(t) {
  return t.player || `/better-man/tools/${encodeURIComponent(t.id)}`;
}

/** BM-35: tools grouped by need, in config order. @returns {{ need: string, tools: Tool[] }[]} */
export function toolsByNeed() {
  /** @type {Map<string, Tool[]>} */
  const groups = new Map();
  for (const t of cfg.tools) groups.set(t.needGroup, [...(groups.get(t.needGroup) ?? []), t]);
  return [...groups].map(([need, tools]) => ({ need, tools }));
}

/** Only links to a real web page leave the app (http/https), never anything else. @param {string} url */
export const isSafeSourceUrl = (url) => /^https?:\/\/[^\s]+$/i.test(String(url ?? ''));

/**
 * BM-38 (spec §2b): what follows the three short questions.
 * - Opened from the heavy-day card or the help path: Help options only, never a booking (Δ054).
 * - "Not really": offer a pro, with "Not now" as prominent as "Book".
 * The other two triggers in the spec (a low "how do you feel now" and frequent use this week) have OPEN thresholds, so
 * they are not built: no number is invented here.
 * @param {{ helped: HelpRating | '', fromHeavy?: boolean }} input
 * @returns {'help_options' | 'pro_offer' | 'done'}
 */
export function afterToolNext({ helped, fromHeavy = false }) {
  if (fromHeavy) return 'help_options';
  return helped === 'Not really' ? 'pro_offer' : 'done';
}

/** @param {unknown} id @returns {SoloChallenge | null} */
export function challengeById(id) {
  return cfg.soloChallenges.find((c) => c.id === id) ?? null;
}

/** @typedef {{ id: string, startedAt: number, days: string[], left: boolean }} Solo one solo challenge: the days he did it, never the days he did not */
/** @typedef {{ tool: string, at: number, helped?: string }} ToolUse */

/** @typedef {{ weeks: number, days?: number }} SoloLength */
/** @param {SoloLength} ch how long it runs, in days */
const soloDays = (ch) => ch.days ?? ch.weeks * 7;
/** in words @param {SoloLength} ch */
export const soloLength = (ch) => (ch.days ? `${ch.days} days` : `${ch.weeks} weeks`);
/** When its time is up: midnight that many days after the day he started. @param {Solo} c @param {SoloLength} ch */
export function soloEnds(c, ch) {
  const d = new Date(c.startedAt);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + soloDays(ch)).getTime();
}
/** @param {Solo | null | undefined} c @param {SoloLength} ch @param {number} now @returns {'new' | 'active' | 'left' | 'over'} */
export function soloPhase(c, ch, now) {
  if (!c) return 'new';
  if (now >= soloEnds(c, ch)) return 'over';
  return c.left ? 'left' : 'active';
}
/**
 * N95: no ranking, no winner; Not today changes nothing, leaving is silent and keeps his days, and one day counts once.
 * Start again after the weeks are up begins at nothing. Returns null when there is nothing to keep.
 * @param {Solo | null} c @param {'start' | 'done' | 'leave' | 'resume'} action @param {{ id: string } & SoloLength} ch @param {number} now @returns {Solo | null}
 */
export function soloStep(c, action, ch, now) {
  const phase = soloPhase(c, ch, now), today = dayOf(now);
  if (action === 'start') return phase === 'new' || phase === 'over' ? { id: ch.id, startedAt: now, days: [], left: false } : c;
  if (!c || phase === 'over') return c;
  if (action === 'leave') return { ...c, left: true };
  if (action === 'resume') return { ...c, left: false };
  return c.left || c.days.includes(today) ? c : { ...c, days: [...c.days, today] };
}

/** the two breathing tools are known by either of their addresses @param {string} id */
export const toolAt = (id) => cfg.tools.find((t) => t.id === id || t.player === `/tools/${id}`);
/** @param {string} id the tool's plain name */
const toolName = (id) => toolAt(id)?.name ?? null;

/** Two answers about the same tool within a minute are one finish (he reloaded or went back): the later answer stands.
 *  @param {ToolUse | undefined} last @param {ToolUse} next */
export const sameFinish = (last, next) => !!last && last.tool === next.tool && next.at - last.at >= 0 && next.at - last.at < 60_000;

/**
 * BM-41: what his own answers show, each with its reason. Counting only: no model, no guess about how he is. Too few
 * answers say nothing. The numbers are stand-ins (config `patterns`).
 * @param {ToolUse[]} uses @returns {{ text: string, why: string }[]}
 */
export function patternsFrom(uses) {
  /** @type {Map<string, string[]>} */
  const by = new Map();
  for (const u of uses) { const n = toolName(u.tool); if (n && u.helped) by.set(n, [...(by.get(n) ?? []), u.helped]); }
  const out = [];
  for (const [name, a] of by) {
    if (a.length < cfg.patterns.minAnswers) continue;
    const yes = a.filter((x) => x === 'Yes').length, bit = a.filter((x) => x === 'A bit').length, no = a.length - yes - bit;
    out.push({ text: yes * 2 > a.length ? `${name} mostly helps you.` : no * 2 > a.length ? `${name} mostly doesn't help you. Another tool may suit you better.` : `${name} helps you some of the time.`, why: `Because you answered ${a.length} times: ${yes} yes, ${bit} a bit, ${no} not really.` });
  }
  if (uses.length >= cfg.patterns.minUses) {
    const parts = /** @type {const} */ ([['in the morning', 5, 12], ['in the afternoon', 12, 18], ['in the evening', 18, 23]]);
    const hour = (/** @type {ToolUse} */ u) => new Date(u.at).getHours();
    /** @type {{ when: string, n: number }[]} */
    const counts = parts.map(([when, a, b]) => ({ when, n: uses.filter((u) => hour(u) >= a && hour(u) < b).length }));
    counts.push({ when: 'late at night', n: uses.length - counts.reduce((t, c) => t + c.n, 0) });
    const top = counts.sort((a, b) => b.n - a.n)[0];
    if (top.n * 2 > uses.length) out.push({ text: `You mostly reach for a tool ${top.when}.`, why: `Because ${top.n} of the ${uses.length} times were ${top.when}.` });
  }
  return out;
}
