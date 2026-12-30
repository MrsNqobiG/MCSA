import { keyProblems } from './field-reseal';
import { log } from './log';
import { recordFailOpen, setFieldKeys } from './metrics';
import { isStopping } from './shutdown';

/**
 * L942: asked at every five-minute tick, and it rests in between: every five minutes while something is wrong, every fifteen while part
 * could not be asked, once an hour while all is right. Another server can start to write under a key this one lacks, and a check reads
 * the first bytes of every stored value, so a busy database is not asked again at once.
 */
const FAULTS = ['missing', 'wrong', 'oldFormat'] as const;
let rest = 0, found = { missing: 0, wrong: 0, oldFormat: 0 }, seenIn: Record<(typeof FAULTS)[number], string[]> = { missing: [], wrong: [], oldFormat: [] };
export async function checkKeys(): Promise<void> {
  if (rest-- > 0) return;
  rest = 2;
  try {
    const k = await keyProblems(undefined, { stop: isStopping });
    if (isStopping()) return; // cut short, not failed
    const now = { missing: k.missing.length || Number(k.noKey), wrong: k.wrong.length, oldFormat: Number(k.oldFormat) };
    // a fault stays until every column that showed it was read again; another column that can't be read does not keep it alive
    const seen = { ...k.seenIn };
    for (const f of FAULTS) {
      const still = seenIn[f].filter((c) => k.unread.includes(c));
      if (still.length) { now[f] = Math.max(now[f], found[f]); seen[f] = [...new Set([...seen[f], ...still])]; }
    }
    seenIn = seen; setFieldKeys(found = now);
    const right = now.missing + now.wrong + now.oldFormat === 0;
    if (!right) { rest = 0; log.error('field_keys_not_right', {}); } // no key id: the monitor's incident has the counts
    if (k.unchecked || k.badEntries) throw new Error('part of the check failed');
    if (right) rest = 11;
  } catch { if (isStopping()) return; log.error('field_key_check_failed', {}); recordFailOpen('field_key_check_failed'); }
}
