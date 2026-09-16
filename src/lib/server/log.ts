/**
 * The ONLY sanctioned logging surface (scripts/audit/log-scan.mjs forbids console.*
 * elsewhere in server code). Structured, server-side, and content-free by contract:
 * fields are whitelisted — no message bodies, no check-in values, no tokens, no
 * cookies, no auth headers, ever (CLAUDE.md §4).
 */
const ALLOWED_FIELDS = new Set([
  'eventType', 'route', 'status', 'ms', 'store', 'ticketId', 'accountId', 'reason', 'count', 'kind', 'name'
]);

function sanitise(fields: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (ALLOWED_FIELDS.has(k)) out[k] = v;
    else out[`_dropped_${k}`] = true; // the field name survives, the value never does
  }
  return out;
}

function emit(level: 'info' | 'warn' | 'error', msg: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({ t: new Date().toISOString(), level, msg, ...sanitise(fields) });
  // eslint-disable-next-line no-console
  console[level === 'info' ? 'log' : level](line);
}

export const log = {
  info: (msg: string, f?: Record<string, unknown>) => emit('info', msg, f),
  warn: (msg: string, f?: Record<string, unknown>) => emit('warn', msg, f),
  error: (msg: string, f?: Record<string, unknown>) => emit('error', msg, f)
};
