/**
 * The ONLY sanctioned logging surface (scripts/audit/log-scan.mjs forbids console.*
 * elsewhere in server code). Structured, server-side, and content-free by contract:
 * fields are whitelisted — no message bodies, no check-in values, no tokens, no
 * cookies, no auth headers, ever (CLAUDE.md §4).
 */
const ALLOWED_FIELDS = new Set([
  'eventType', 'route', 'status', 'ms', 'store', 'ticketId', 'accountId', 'reason', 'count', 'kind', 'name'
]);

// CI-F8/F9 (corrector A, 19 Dec 2026): a whitelisted NAME is not enough — its VALUE must be a number, a boolean,
// or a short slug (ids, routes, codes, event kinds). Prose (spaces, punctuation, length) is replaced, never logged.
// The msg is an event name in snake_case; anything else becomes "unnamed_event". scripts/audit/log-scan.mjs
// enforces the same at build time; this is the second line.
const EVENT = /^[a-z0-9_]{1,64}$/;
const SLUG = /^[A-Za-z0-9_.:/-]{0,80}$/;

function safeValue(v: unknown): unknown {
  if (typeof v === 'number' || typeof v === 'boolean' || v === null || v === undefined) return v;
  if (typeof v === 'string' && SLUG.test(v)) return v;
  return '_redacted';
}

/** @public exported for tests/unit/log-sanitise.test.ts */
export function sanitise(fields: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (ALLOWED_FIELDS.has(k)) out[k] = safeValue(v);
    else out[`_dropped_${k}`] = true; // the field name survives, the value never does
  }
  return out;
}

/** @public exported for tests/unit/log-sanitise.test.ts */
export const eventName = (msg: unknown): string => (typeof msg === 'string' && EVENT.test(msg) ? msg : 'unnamed_event');

function emit(level: 'info' | 'warn' | 'error', msg: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({ t: new Date().toISOString(), level, msg: eventName(msg), ...sanitise(fields) });
  // eslint-disable-next-line no-console
  console[level === 'info' ? 'log' : level](line);
}

export const log = {
  info: (msg: string, f?: Record<string, unknown>) => emit('info', msg, f),
  warn: (msg: string, f?: Record<string, unknown>) => emit('warn', msg, f),
  error: (msg: string, f?: Record<string, unknown>) => emit('error', msg, f)
};
