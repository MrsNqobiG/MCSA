import { createHash } from 'node:crypto';
import cfg from '../../../config/moderator-training.v0.json';
import guide from '../../../config/moderator-guide.v0.json';
import { getPool, inOne } from './db';
import { auditEvent } from './audit';

/**
 * N61 (L972): a new moderator's training. OPERATIONAL store. Part by part, in any order, then he signs that he works by the guidance.
 * Until then authz.ts opens no live queue to a moderator who joined by a link. Which answer he picked is never kept.
 */
export const PARTS = cfg.parts.map((p) => p.id);
/** the exact words he signs for */
export const VERSION = createHash('sha256').update(JSON.stringify([cfg.parts, cfg.sign, guide.guide])).digest('hex').slice(0, 16);
/** SQL: he came in by a link, and that link gave him the role. `a` is his account. */
export const BY_LINK = `(a.role = 'moderator' AND EXISTS (SELECT 1 FROM operational.approvals p WHERE p.subject_id = a.id AND p.kind = 'give_role' AND p.role = 'moderator' AND p.outcome = 'approved' AND p.derived_from = 'staff_invite'))`;
/** SQL for the session (auth.ts): by a link, and he has not signed */
export const DUE = `(${BY_LINK} AND NOT EXISTS (SELECT 1 FROM operational.staff_training t WHERE t.account_id = a.id AND t.signed_at IS NOT NULL))`;

export interface Training { done: string[]; signedAt: string | null; current: boolean }
export async function training(me: string): Promise<Training> {
  const r = (await getPool('operational').query('SELECT done, version, signed_at FROM operational.staff_training WHERE account_id = $1', [me])).rows[0];
  return { done: PARTS.filter((p) => r?.done.includes(p)), signedAt: r?.signed_at?.toISOString() ?? null, current: r?.version === VERSION };
}
/** false: not the right answer, so nothing is kept */
export async function finishPart(me: string, part: string, answer: number): Promise<boolean> {
  if (cfg.parts.find((p) => p.id === part)?.right !== answer) return false;
  await getPool('operational').query(
    `INSERT INTO operational.staff_training AS t (account_id, done) VALUES ($1, ARRAY[$2::text])
       ON CONFLICT (account_id) DO UPDATE SET done = array_append(t.done, $2::text) WHERE NOT $2::text = ANY(t.done)`, [me, part]);
  return true;
}
export async function sign(me: string, version: string): Promise<'ok' | 'not_done' | 'changed'> {
  if (version !== VERSION) return 'changed';
  const out = await inOne(async (c) => {
    const r = (await c.query('SELECT done, version FROM operational.staff_training WHERE account_id = $1 FOR UPDATE', [me])).rows[0];
    if (!PARTS.every((p) => r?.done.includes(p))) return 'not_done' as const;
    if (r.version === VERSION) return 'again' as const;
    await c.query('UPDATE operational.staff_training SET signed_at = now(), version = $2 WHERE account_id = $1', [me, VERSION]);
    return 'new' as const;
  });
  if (out === 'new') await auditEvent(me, 'staff.training_signed', { version: VERSION });
  return out === 'not_done' ? out : 'ok';
}
/** s23: his own training. For rights.ts, when that file is free (L973). */
export async function trainingExport(me: string): Promise<{ partsDone: string[]; signedAt: string | null; version: string | null; outsideCourseAt: string | null } | null> {
  const r = (await getPool('operational').query('SELECT done, version, signed_at, course_at FROM operational.staff_training WHERE account_id = $1', [me])).rows[0];
  return r ? { partsDone: r.done, signedAt: r.signed_at?.toISOString() ?? null, version: r.version, outsideCourseAt: r.course_at?.toISOString() ?? null } : null;
}
