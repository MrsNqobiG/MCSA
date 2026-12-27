import { getPool } from './db';
import { FMT_DATE_TIME } from '$lib/sa-time';

/**
 * F35 (N34, ST-19): his consent receipts. Read only: every row is what the consent records already hold, with the exact words he
 * saw. A receipt's number is his own count (1 is his first), so it says nothing about anyone else. Titles are ⟦COPY-UNREVIEWED⟧.
 */
const TITLE: Record<string, string> = {
  attest_18_plus: 'You are 18 or older', notice_read: 'You read the privacy notice', special_info_feelings: 'Information about how you feel',
  crisis_request_once: 'Sending one help request', fireside_private: 'Joining a private Fireside', grootman_share: 'Sharing a goal with your grootman',
  ask_expert: 'Asking a professional a question', majita_map: 'Being counted on the Majita map',
  share_details: 'Sharing your name and area with a professional', session_notes: 'Notes about your sessions', journal_share: 'Sending journal entries to a professional', tool_share: 'Sending your tool count to a professional'
};
/** The list says less than the receipt: whoever picks up his phone must not read there that he asked for help or joined a private Fireside. */
const PRIVATE = new Set(['crisis_request_once', 'fireside_private', 'ask_expert', 'share_details', 'session_notes', 'journal_share', 'tool_share']);
/** said once, about one moment; the rest stand until he changes them */
const ONCE = new Set(['attest_18_plus', 'notice_read', 'crisis_request_once']);
/** these stand for one thing at a time, and several can stand at once; so a yes says what ends it, never that it counts now */
const UNTIL: Record<string, string> = { fireside_private: 'Yes, until you leave that Fireside', grootman_share: 'Yes, until you stop sharing that goal', share_details: 'Yes, until you stop, or that booking is cancelled' };
/** what he can change in the privacy centre */
const SWITCHES = new Set(['special_info_feelings', 'app_experience', 'crisis_features', 'research', 'messages']);

export interface Receipt { n: number; title: string; listTitle: string; at: string; when: string; granted: boolean; status: string; version: string; wording: string; canChange: boolean }

export async function receipts(accountId: string): Promise<Receipt[]> {
  const { rows } = await getPool('operational').query(
    `SELECT r.purpose, r.granted, r.captured_at AS at, r.wording_version AS version, w.wording,
            row_number() OVER (ORDER BY r.id)::int AS n, lead(r.captured_at) OVER (PARTITION BY r.purpose ORDER BY r.id) AS next
       FROM operational.consent_records r JOIN operational.consent_wordings w ON w.version = r.wording_version
      WHERE r.account_id = $1 ORDER BY r.id DESC`, [accountId]);
  const status = (r: (typeof rows)[number]): string => {
    if (ONCE.has(r.purpose)) return r.granted ? 'Yes, that once' : 'No';
    if (UNTIL[r.purpose]) return r.granted ? UNTIL[r.purpose] : 'You stopped it';
    if (r.next) return `${r.granted ? 'Yes' : 'No'}, until we got your next answer on ${FMT_DATE_TIME.format(r.next as Date)}`;
    return r.granted ? 'Yes, and it counts now' : 'No, and it counts now';
  };
  const title = (r: (typeof rows)[number]): string => TITLE[r.purpose] ?? String(r.wording).split(' — ')[0];
  return rows.map((r) => ({
    n: r.n, title: title(r), listTitle: PRIVATE.has(r.purpose) ? 'A private choice' : title(r), at: (r.at as Date).toISOString(), when: FMT_DATE_TIME.format(r.at as Date), granted: r.granted,
    status: status(r),
    version: r.version, wording: r.wording, canChange: SWITCHES.has(r.purpose) && !r.next
  }));
}
