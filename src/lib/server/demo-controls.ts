import cfg from '../../../config/demo-paths.v0.json';
import launch from '../../../config/prelaunch-gates.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { clinicalRules } from './env';

/**
 * AD-16 (F244) — what an admin needs to prepare a demo or a hallway test. Demo is the server's own setting (CLINICAL_RULES_MODE), read here and
 * never changed here: it stays on until a person has signed the launch list. The data is not reset from the web either (tools/demo-db.mjs does it).
 */
type Me = { accountId: string; role: string };
export interface Path { id: string; name: string; as: string; steps: { do: string; open: string }[] }
export interface Demo { on: boolean; open: string[]; accounts: { role: string; handles: string[]; more: number }[]; last: Record<string, { at: string; stuckAt: number | null; who: string | null }> }
export const PATHS: Path[] = Object.entries(cfg.paths).map(([id, p]) => ({ id, ...p }));
const admin = (me: Me) => { if (me.role !== 'admin') throw new Error('forbidden'); }, ROLES = ['member', 'expert', 'moderator', 'admin'], SHOWN = 5;

export async function demo(me: Me): Promise<Demo> {
  admin(me); const op = getPool('operational');
  const made = (await op.query(`SELECT role, (array_agg(handle ORDER BY created_at, handle))[1:${SHOWN}] AS handles, count(*)::int AS n FROM operational.accounts WHERE source LIKE 'seed-%' AND deletion_requested_at IS NULL GROUP BY role`)).rows;
  const last = (await op.query('SELECT DISTINCT ON (r.path) r.path, r.captured_at, r.stuck_at, a.handle FROM operational.demo_runs r LEFT JOIN operational.accounts a ON a.id = r.walked_by ORDER BY r.path, r.captured_at DESC')).rows;
  return {
    on: clinicalRules().mode === 'demo', open: launch.gates.filter((g) => g.blockingForProduction && !g.signedOff).map((g) => g.title),
    accounts: ROLES.map((role) => { const m = made.find((x) => x.role === role); return { role, handles: m?.handles ?? [], more: Math.max(0, (m?.n ?? 0) - SHOWN) }; }),
    last: Object.fromEntries(last.map((r) => [r.path, { at: r.captured_at.toISOString(), stuckAt: r.stuck_at, who: r.handle }]))
  };
}
/** He walked a path. `stuckAt` is the step that went wrong, null when it all worked. */
export async function walked(me: Me, path: string, stuckAt: number | null): Promise<boolean> {
  admin(me); const p = PATHS.find((x) => x.id === path); if (!p || (stuckAt !== null && !(Number.isInteger(stuckAt) && stuckAt >= 1 && stuckAt <= p.steps.length))) return false;
  await getPool('operational').query('INSERT INTO operational.demo_runs (path, stuck_at, walked_by) VALUES ($1, $2, $3)', [path, stuckAt, me.accountId]);
  await auditEvent(me.accountId, 'demo.walked', { path }); return true;
}
