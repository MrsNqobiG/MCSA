// Batch 07, part 1 (N86, N87, MJ-18, MJ-19): the words of crews (real since F7: src/lib/server/crews.ts; the demo crews serve only huddle, awards and merge), and of MJ-17, N97, N102, N103 (real since F2:
// src/lib/server/walls.ts and shoutouts.ts).
// Zero side effects, zero network calls, zero AI, strict boundary validation.
import cfg from '../../config/crews-community.v0.json';

/**
 * @typedef {{
 *   id: string,
 *   name: string,
 *   themeId: string,
 *   themeLabel: string,
 *   language: string,
 *   time: string,
 *   province: string,
 *   guideType: string,
 *   guideHandle: string,
 *   sensitive: boolean,
 *   code: string,
 *   full: boolean
 * }} DemoCrew
 */

export const CREWS_COMMUNITY = cfg;
/** @type {readonly DemoCrew[]} */
export const DEMO_CREWS = /** @type {DemoCrew[]} */ (cfg.crews.demoCrews);
