/**
 * The ONLY sanctioned logging surface (scripts/audit/log-scan.mjs forbids console.*
 * elsewhere in server code). Structured, server-side, and content-free by contract:
 * fields are whitelisted — no message bodies, no check-in values, no tokens, no
 * cookies, no auth headers, ever (CLAUDE.md §4).
 */
const ALLOWED_FIELDS = new Set([
  'eventType', 'route', 'status', 'ms', 'store', 'ticketId', 'accountId', 'reason', 'count', 'kind', 'name'
]);

// L1007: an allowed name is not enough. A value is a number, a boolean or a short code (an id, a route, a kind): nothing
// with a space in it. The text is an event name. scripts/audit/log-scan.mjs asks the same of the code; this is the
// second line, for what that check cannot see. One single word would still pass here.
const EVENT = /^[a-z0-9_]{1,64}$/;
const CODE = /^[\w.:/[\]-]{0,80}$/;
const NAME = /^\w{1,40}$/;
const safe = (v: unknown) => (v == null || typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && CODE.test(v)) ? v : '_left_out');

function sanitise(fields: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (ALLOWED_FIELDS.has(k)) out[k] = safe(v);
    else out[`_dropped_${NAME.test(k) ? k : 'field'}`] = true; // the field name survives, the value never does
  }
  return out;
}

function emit(level: 'info' | 'warn' | 'error', msg: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({ t: new Date().toISOString(), level, msg: EVENT.test(msg) ? msg : 'unnamed_event', ...sanitise(fields) });
  // eslint-disable-next-line no-console
  console[level === 'info' ? 'log' : level](line);
}

export const log = {
  info: (msg: string, f?: Record<string, unknown>) => emit('info', msg, f),
  warn: (msg: string, f?: Record<string, unknown>) => emit('warn', msg, f),
  error: (msg: string, f?: Record<string, unknown>) => emit('error', msg, f)
};
