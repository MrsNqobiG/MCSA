import { createHash } from 'node:crypto';
import { getPool } from './db';
import { auditEvent } from './audit';
import { sniff } from './experts';

/**
 * F400 (RS-02): the ethics committee's letter. One admin puts it with a draft; a different one must open that very file before the study can open to men
 * (studies.ts, and the database refuses it too). Putting a letter there counts as changing the study, so the one who does can't be the one who opens it.
 * The file is what its first bytes say it is; its name is not kept. OPERATIONAL store. ⟦OPEN-OPERATOR⟧ how long a letter is kept after a study closes.
 */
export const MOST_BYTES = 900_000; // under the live server's 1 MB for one request
type Me = { accountId: string; role: string };
export type NoLetter = 'forbidden' | 'moved' | 'no_file' | 'too_big' | 'wrong_kind';
export interface Letter { kb: number; at: string; read: boolean }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, op = () => getPool('operational');
const isAdmin = async (me: Me) => me.role === 'admin' && !!(await op().query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount;

export async function putLetter(me: Me, study: string, file: Buffer): Promise<{ ok: true } | { ok: false; reason: NoLetter }> {
  const no = (reason: NoLetter) => ({ ok: false as const, reason });
  if (!(await isAdmin(me))) return no('forbidden'); if (!UUID.test(study)) return no('moved'); if (!file.length) return no('no_file'); if (file.length > MOST_BYTES) return no('too_big');
  const mime = sniff(file); if (!mime) return no('wrong_kind');
  const c = await op().connect();
  try {
    await c.query('BEGIN');
    if (!(await c.query(`UPDATE operational.studies SET made_by = $2 WHERE id = $1 AND status = 'draft'`, [study, me.accountId])).rowCount) { await c.query('ROLLBACK'); return no('moved'); }
    await c.query(`INSERT INTO operational.study_letters (study_id, mime, file, sha256) VALUES ($1, $2, $3, $4) ON CONFLICT (study_id) DO UPDATE SET mime = EXCLUDED.mime, file = EXCLUDED.file, sha256 = EXCLUDED.sha256, captured_at = now()`, [study, mime, file, createHash('sha256').update(file).digest('hex')]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me.accountId, 'study.letter_added', { study }); return { ok: true };
}
/** what the study's page says about it: `read` is whether this admin opened the one that is there now */
export async function letterOf(me: Me, study: string): Promise<Letter | null> {
  if (!(await isAdmin(me))) throw new Error('forbidden'); if (!UUID.test(study)) return null;
  const r = (await op().query(`SELECT length(l.file) AS n, l.captured_at AS at, EXISTS (SELECT 1 FROM operational.study_letter_reads r WHERE r.study_id = l.study_id AND r.sha256 = l.sha256 AND r.read_by = $2) AS read FROM operational.study_letters l WHERE l.study_id = $1`, [study, me.accountId])).rows[0];
  return r ? { kb: Math.max(1, Math.round(r.n / 1000)), at: r.at.toISOString(), read: r.read } : null;
}
/** The file itself. That he opened it is written down first: without that, nothing is given. */
export async function openLetter(me: Me, study: string): Promise<{ mime: string; file: Buffer } | null> {
  if (!(await isAdmin(me)) || !UUID.test(study)) return null;
  const r = (await op().query('SELECT mime, file, sha256 FROM operational.study_letters WHERE study_id = $1', [study])).rows[0]; if (!r) return null;
  await auditEvent(me.accountId, 'study.letter_opened', { study });
  await op().query('INSERT INTO operational.study_letter_reads (study_id, sha256, read_by) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [study, r.sha256, me.accountId]);
  return { mime: r.mime, file: r.file };
}
