import cfg from '../../../config/moderator-training.v0.json';
import { getPool } from './db';
import { ON } from './shifts';
import { BY_LINK, DUE } from './staff-training';

/**
 * L973: when a moderator leaves the review queue to somebody else. It is only ever closed to him while a colleague who may open it is on shift
 * NOW: a post from a man who may not be okay never waits because nobody is allowed to look. OPERATIONAL store, no post and no man is read here.
 * ⟦CLINICIAN-UNSIGNED⟧ the setting: docs/quality/signoff/items/clinician/N61.md.
 */
/** he joined by a link and nobody wrote down that he did the outside course. `a` is his account */
const NO_COURSE = `(${BY_LINK} AND NOT EXISTS (SELECT 1 FROM operational.staff_training c WHERE c.account_id = a.id AND c.course_at IS NOT NULL))`;
/** a moderator or admin on shift, and not on a break, who may open the queue himself: `course`, the setting */
const MAY = `a.role IN ('moderator', 'admin') AND a.deletion_requested_at IS NULL AND ${ON} AND COALESCE(s.rest_until <= now(), true) AND NOT ${DUE} AND NOT ($2 AND ${NO_COURSE})
   AND (a.mfa_totp_enc IS NOT NULL OR EXISTS (SELECT 1 FROM operational.webauthn_credentials w WHERE w.account_id = a.id))`;

export async function reviewClosed(me: string, course: boolean = cfg.reviewWaitsForCourse): Promise<'course' | 'rest' | null> {
  const r = (await getPool('operational').query(
    `SELECT ($2 AND ${NO_COURSE}) AS course, EXISTS (SELECT 1 FROM operational.staff_shifts s WHERE s.account_id = a.id AND ${ON} AND s.rest_until > now()) AS rest, EXISTS (SELECT 1 FROM operational.staff_shifts s JOIN operational.accounts a ON a.id = s.account_id WHERE s.account_id <> $1 AND ${MAY}) AS other
       FROM operational.accounts a WHERE a.id = $1`, [me, course])).rows[0];
  return !r?.other ? null : r.course ? 'course' : r.rest ? 'rest' : null;
}
