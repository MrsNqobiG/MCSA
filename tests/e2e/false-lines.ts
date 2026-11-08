/**
 * One list of lines that must never be shown or said as current (shared by the demo rehearsal and the
 * presenter-documents test, so a line removed from the app can never stay in the script).
 */

/** Lines removed from the screens in L122: false, invented or against a LOCKED rule. */
export const REMOVED_LINES: RegExp[] = [/NPC/, /All current/i, /supervised weekly/i, /three languages/i, /Add a photo/i, /Sharp\. See you tomorrow/,
  /hosting is in South Africa/i, /12 months after your last visit/i, /Read, correct/i]; // L134

/** The "Do not claim" list of docs/submission/DEMO_SCRIPT.md, as words that must never be on a demo screen. */
export const FALSE_LINES: RegExp[] = [/load[- ]tested/i, /penetration[- ]tested|pen[- ]tested/i, /clinically approved/i, /legally reviewed/i, /deployed/i, /AI (decides|reads)/i, /will call you/i, /a counsellor will/i,
  ...REMOVED_LINES, // L122
  /built to .*per-record|per-record key/i]; // L123: per-record keys are designed, not built
