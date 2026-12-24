import { getPool } from './db';

/**
 * GH1 — "My consent receipts" (harvest of Gemini N34 / ST-19, rebuilt on our store; Gemini's six-store wiring not used).
 * s11: the burden of proof is ours, so a man can read every consent record we hold for him: what it was for, on or off,
 * when, the wording version and the exact words he saw. Read from operational.consent_records + consent_wordings
 * (append-only, migration 0006): a withdrawal is a new row on top; nothing earlier disappears.
 * Never another man's row; no account id leaves this function. Paged by an opaque cursor (the record id), newest first.
 * Labels are plain words written by the build: ⟦COPY-UNREVIEWED⟧.
 */
export const RECEIPT_LABELS: Readonly<Record<string, string>> = {
  attest_18_plus: 'I am 18 or older',
  notice_read: 'I read the privacy notice',
  special_info_feelings: 'Keeping what I share about my feelings',
  app_experience: 'App experience',
  crisis_features: 'Crisis features',
  research: 'Research',
  messages: 'Messages',
  crisis_request_once: 'Yes, for one help request only',
  fireside_private: 'Joining a private Fireside',
  grootman_share: 'Sharing a goal with my grootman',
  ask_expert: 'Asking a professional a question',
  majita_map: 'Counting me on the Majita map'
};
const ONE_OFF = new Set(['crisis_request_once']);
const CURSOR = /^r([1-9]\d{0,17})$/;

export interface Receipt {
  purpose: string;
  label: string;
  granted: boolean;
  oneOff: boolean;
  at: string;
  wordingVersion: string;
  words: string;
}

export async function consentReceiptsFor(
  accountId: string,
  opts: { limit?: number; before?: string } = {}
): Promise<{ items: Receipt[]; next: string | null }> {
  const limit = Math.min(Math.max(Math.trunc(opts.limit ?? 50), 1), 200);
  let before: string | null = null;
  if (opts.before !== undefined) {
    const m = CURSOR.exec(opts.before);
    if (!m) throw new Error('receipts: bad cursor');
    before = m[1];
  }
  const { rows } = await getPool('operational').query(
    `SELECT r.id::text AS id, r.purpose, r.granted, r.at, r.wording_version, w.wording
       FROM operational.consent_records r
       JOIN operational.consent_wordings w ON w.version = r.wording_version
      WHERE r.account_id = $1 AND ($2::bigint IS NULL OR r.id < $2::bigint)
      ORDER BY r.id DESC
      LIMIT $3`,
    [accountId, before, limit + 1]
  );
  const page = rows.slice(0, limit);
  return {
    items: page.map((r) => ({
      purpose: r.purpose,
      label: RECEIPT_LABELS[r.purpose] ?? r.purpose,
      granted: r.granted === true,
      oneOff: ONE_OFF.has(r.purpose),
      at: new Date(r.at).toISOString(),
      wordingVersion: r.wording_version,
      words: r.wording
    })),
    next: rows.length > limit ? `r${page[page.length - 1].id}` : null
  };
}
