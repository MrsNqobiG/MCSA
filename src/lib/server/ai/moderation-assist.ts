import { getPool } from '../db';
import { auditEvent } from '../audit';
import { aiSettings } from '../env';
import { presortWith } from '../../lexicon.js';
import lexicon from '../../../../config/lexicon.v2.json';
import { provider as defaultProvider, PROMPT_VERSION, type ModerationProvider } from './provider';

/**
 * L75 — the moderator assistant (moderator spec M10; operator/OPERATOR_AI_v1.md). A moderator presses
 * "Ask for an AI suggestion" on a reported POST in the enforcement queue; this decides whether anything
 * may be sent at all, and records what came back. Every rule below is tested in tests/tier1/ai-moderation.test.ts:
 *   - AI_MODE off → nothing happens;
 *   - only post reports (member and DM reports are never sent: DMs are private, profiles not needed);
 *   - synthetic mode → only seeded synthetic posts (is_demo) are sent;
 *   - the SAME keyword pre-sort the posts use runs first: any distress or GBV hit → never sent (the
 *     distress queue is never AI's, moderator spec M10; CLAUDE.md §2 keeps the crisis path AI-free);
 *   - only the post's text is sent — no handle, ids, room, reporter or the reporter's words;
 *   - the outcome is a SUGGESTION stored beside the report; the moderator's own decision is unchanged
 *     (POPIA s71), and afterwards `followed` records whether it matched;
 *   - the audit log gets ids and a status only.
 */
export type SkipReason = 'not_a_post' | 'post_gone' | 'synthetic_only' | 'possible_distress';
export type AssistView = {
  status: 'suggested' | 'skipped' | 'unavailable';
  skipReason: SkipReason | null;
  category: string | null;
  suggestedDecision: 'removed' | 'kept' | null;
  draftNote: string | null;
  reason: string | null;
};

export function aiAssistOn(): boolean {
  return aiSettings().mode !== 'off';
}

export async function requestSuggestion(
  reportId: string,
  moderatorId: string,
  opts: { provider?: ModerationProvider; mode?: 'off' | 'synthetic' | 'live' } = {}
): Promise<AssistView | null> {
  const mode = opts.mode ?? aiSettings().mode;
  if (mode === 'off') return null;
  const op = getPool('operational');
  const { rows } = await op.query(
    `SELECT r.target_kind, p.body, p.is_demo, p.deleted_at
       FROM operational.reports r
       LEFT JOIN operational.posts p ON r.target_kind = 'post' AND p.id::text = r.target_ref
      WHERE r.id = $1 AND r.status = 'open'`,
    [reportId]
  );
  if (!rows.length) return null;
  const r = rows[0];

  const skip = async (why: SkipReason) => store(reportId, moderatorId, { status: 'skipped', skipReason: why });
  if (r.target_kind !== 'post') return skip('not_a_post');
  if (r.body == null || r.deleted_at) return skip('post_gone');
  if (mode === 'synthetic' && r.is_demo !== true) return skip('synthetic_only');
  if (presortWith(lexicon as never, String(r.body)).categories.length) return skip('possible_distress');

  const p = opts.provider ?? defaultProvider();
  const s = await p.suggest(String(r.body)); // the post's text — and nothing else
  if (!s || s.draftNote.length > 300 || s.reason.length > 300) return store(reportId, moderatorId, { status: 'unavailable' }, p.model);
  return store(reportId, moderatorId, {
    status: 'suggested',
    category: s.category,
    suggestedDecision: s.suggestion === 'remove' ? 'removed' : s.suggestion === 'keep' ? 'kept' : null,
    draftNote: s.draftNote.trim() || null,
    reason: s.reason.trim()
  }, p.model);
}

async function store(reportId: string, moderatorId: string, v: Partial<AssistView> & { status: AssistView['status'] }, model?: string): Promise<AssistView> {
  const { rows } = await getPool('operational').query(
    `INSERT INTO operational.ai_suggestions (report_id, requested_by, status, skip_reason, model, prompt_version, category, suggested_decision, draft_note, reason)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
    [reportId, moderatorId, v.status, v.skipReason ?? null, model ?? null, v.status === 'skipped' ? null : PROMPT_VERSION,
     v.category ?? null, v.suggestedDecision ?? null, v.draftNote ?? null, v.reason ?? null]
  );
  await auditEvent(moderatorId, 'moderate.ai_suggested', { reportId, suggestionId: rows[0].id, status: v.status }); // ids and status only
  return { status: v.status, skipReason: v.skipReason ?? null, category: v.category ?? null, suggestedDecision: v.suggestedDecision ?? null, draftNote: v.draftNote ?? null, reason: v.reason ?? null };
}

/** The latest suggestion per report, for the queue view. */
export async function latestSuggestions(reportIds: string[]): Promise<Record<string, AssistView>> {
  if (!reportIds.length) return {};
  const { rows } = await getPool('operational').query(
    `SELECT DISTINCT ON (report_id) report_id, status, skip_reason, category, suggested_decision, draft_note, reason
       FROM operational.ai_suggestions WHERE report_id = ANY($1) ORDER BY report_id, created_at DESC`,
    [reportIds]
  );
  return Object.fromEntries(rows.map((x) => [x.report_id, {
    status: x.status, skipReason: x.skip_reason, category: x.category, suggestedDecision: x.suggested_decision, draftNote: x.draft_note, reason: x.reason
  }]));
}

/** After a moderator decides: did the decision match the latest suggestion? (accuracy in use, never a judgement of him) */
export async function recordDecision(reportId: string, decision: 'kept' | 'removed'): Promise<void> {
  await getPool('operational').query(
    `UPDATE operational.ai_suggestions SET followed = (suggested_decision = $2)
      WHERE id = (SELECT id FROM operational.ai_suggestions WHERE report_id = $1 AND status = 'suggested' ORDER BY created_at DESC LIMIT 1)
        AND suggested_decision IS NOT NULL`,
    [reportId, decision]
  );
}
