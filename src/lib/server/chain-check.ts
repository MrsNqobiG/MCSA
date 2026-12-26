import type pg from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';

/**
 * L351 — N73 "Audit chain verify", the admin's button. It walks the hash chain in the database (audit.verify_chain(),
 * the same check the Tier-1 tamper test and the monitor use) and answers intact or broken, with how many entries it
 * walked. It never returns an entry's content: only a count, a time and, when broken, the first broken entry's number.
 *
 * "Intact" means nothing written was changed. It does not mean nothing is missing: an entry that was never written
 * (the audit store was down; counted by metrics as audit_write_failed) cannot be found by any walk (Resilience LF).
 * A broken chain is a monitor trigger too (audit_chain_broken: an incident and an evidence pack, for a person).
 *
 * Review fixes (10 Nov): the walk and its count run in ONE repeatable-read snapshot, so entries written meanwhile are
 * never counted as checked; the broken count is the entries walked in the walk's own order (a gap in chain_seq
 * included); every admin who presses is logged, even when two presses share one walk; a walk that finished under
 * COOLDOWN_MS ago is reused, and each walk has a statement timeout, so the button cannot be used to load the database.
 */
export type ChainResult = { state: 'intact' | 'broken'; brokenAt: string | null; rowsChecked: number; checkedAt: string };
export type LastCheck = { at: string; intact: boolean; rows: number } | null;

const COOLDOWN_MS = 30_000;
const WALK_TIMEOUT = '120s';
const WALK_WAIT_MS = 125_000; // L819: the app must wait longer than the database does, or its usual 8 s ends the walk first
let running: Promise<ChainResult> | null = null;
let recent: { result: ChainResult; at: number } | null = null;

export async function checkChain(admin: { accountId: string; role: string }): Promise<ChainResult> {
  let result: ChainResult;
  let shared = true;
  if (recent && Date.now() - recent.at < COOLDOWN_MS) result = recent.result;
  else {
    if (!running) {
      shared = false;
      running = walk().then((r) => { recent = { result: r, at: Date.now() }; return r; }).finally(() => { running = null; });
    }
    result = await running;
  }
  // every press is logged by its own admin; numbers only. "shared" = this press reused a walk another press started.
  await auditEvent(admin.accountId, 'audit.chain_checked', { intact: result.state === 'intact', rows: result.rowsChecked, brokenAt: result.brokenAt, checkedAt: result.checkedAt, shared, role: admin.role });
  return result;
}

async function walk(): Promise<ChainResult> {
  const client = await getPool('audit').connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    await client.query(`SET LOCAL statement_timeout = '${WALK_TIMEOUT}'`);
    const brokenAt = (await client.query({ text: `SELECT audit.verify_chain()::text AS id`, query_timeout: WALK_WAIT_MS } as pg.QueryConfig)).rows[0].id as string | null;
    const rowsChecked = brokenAt == null
      ? ((await client.query({ text: `SELECT count(*)::int n FROM audit.log`, query_timeout: WALK_WAIT_MS } as pg.QueryConfig)).rows[0].n as number)
      // entries before the broken one in the walk's order (chain_seq NULLS LAST, id), plus the broken one itself
      : ((await client.query({ query_timeout: WALK_WAIT_MS, values: [brokenAt], text:
          `SELECT count(*)::int + 1 AS n FROM audit.log l, (SELECT chain_seq AS s, id AS i FROM audit.log WHERE id = $1) b
            WHERE (b.s IS NOT NULL AND l.chain_seq < b.s) OR (b.s IS NULL AND (l.chain_seq IS NOT NULL OR l.id < b.i))` } as pg.QueryConfig)).rows[0].n as number);
    await client.query('COMMIT');
    return { state: brokenAt == null ? 'intact' : 'broken', brokenAt, rowsChecked, checkedAt: new Date().toISOString() };
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

/** The last recorded check, and what it found (read from the chain itself; a check whose entry is still queued shows later). */
export async function lastCheck(): Promise<LastCheck> {
  const r = (await getPool('audit').query(
    `SELECT at, meta FROM audit.log WHERE event_type = 'audit.chain_checked' ORDER BY chain_seq DESC NULLS LAST, id DESC LIMIT 1`
  )).rows[0];
  if (!r) return null;
  return { at: String(r.meta?.checkedAt ?? (r.at as Date).toISOString()), intact: r.meta?.intact === true, rows: Number(r.meta?.rows ?? 0) };
}

/** Tests only: the walk with no log entry (a test that moves chain_seq must not write while it is moved). */
export const _walkForTests = (): Promise<ChainResult> => walk();

/** Tests only: forget the cooldown so a test can walk again at once. */
export function _resetForTests(): void { recent = null; }
