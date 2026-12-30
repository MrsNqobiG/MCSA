import { getPool } from './db';
import { lines, notify } from './notifications';

/**
 * F475 (HP-22, HP-23) — a professional's role ended, or he is leaving MCSA: the men whose question he has not answered are told, so they can ask
 * somebody else. The question stays the man's own, to read and to take back. Only who asked is read here, never a word of it, and nothing is logged.
 */
export async function tellAskers(pro: string): Promise<void> {
  const { rows } = await getPool('clinical').query('SELECT DISTINCT asked_by FROM clinical.expert_questions WHERE expert_ref = $1 AND answered_at IS NULL AND withdrawn_at IS NULL', [pro]);
  for (const r of rows) void notify(r.asked_by, 'System', lines.questionLeft(), null, 'questionLeft').catch(() => {});
  // F486: and those who asked for his notes about them, or said one is wrong
  for (const r of (await getPool('clinical').query('SELECT DISTINCT man_ref FROM clinical.note_asks WHERE pro_ref = $1 AND closed_at IS NULL', [pro])).rows) void notify(r.man_ref, 'System', lines.notesLeft(), null, 'notesLeft').catch(() => {});
}
