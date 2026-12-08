/**
 * db-preflight-core.mjs — L930b: the pure decisions of tools/db-preflight.mjs, so they are table-tested without a database.
 * Facts in, plain messages out. Never sees a URL, a user name or a password.
 */

/**
 * @param {{ v: number, canCreateRoles: boolean, ssl: boolean }} facts what the owner's connection reports
 * @param {{ allowPlaintext: boolean }} opts MCSA_ALLOW_PLAINTEXT_DB=1, set on purpose only
 * @returns {string[]} the reasons to stop; empty means go
 */
export function decide(facts, opts) {
  /** @type {string[]} */
  const fail = [];
  if (!Number.isFinite(facts.v) || facts.v < 160000) fail.push('PostgreSQL 16 or later is required (render.yaml postgresMajorVersion "16")');
  if (!facts.canCreateRoles) fail.push('the owner cannot create roles: the six store roles cannot be made. Stop and ask (docs/deploy/render-setup.md §3)');
  if (!facts.ssl && !opts.allowPlaintext) fail.push('the owner connection is not encrypted. Stop and ask; do not set MCSA_ALLOW_PLAINTEXT_DB without a written decision');
  return fail;
}

/**
 * A connection error as a fixed, plain message: the error's code only, never its text (which can name the user or host).
 * @param {unknown} e
 * @returns {string}
 */
export function explain(e) {
  const code = e && typeof e === 'object' && 'code' in e && typeof e.code === 'string' && /^[A-Z0-9_]{1,40}$/.test(e.code) ? e.code : null;
  const msg = e instanceof Error ? e.message : '';
  if (/does not support SSL/i.test(msg)) return 'could not check: the database refused an encrypted connection (PGSSLMODE=require). Stop and ask; do not turn encryption off without a written decision';
  if (code === '28P01' || code === '28000') return `could not check: the database refused the owner's login (${code})`;
  return `could not check: connection failed (${code ?? 'no code'})`;
}
