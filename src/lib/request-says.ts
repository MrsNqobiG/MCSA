import type { No, Request, State } from '$lib/server/research-requests';
/** F271 (N76): plain words for the researcher and the admins. ⟦COPY-UNREVIEWED⟧ */
export const STATE: Record<State | 'over', string> = { waiting: 'Waiting for the code', submitted: 'Submitted', running: 'Running', checking: 'Waiting for a second admin', released: 'Released', refused: 'Not released', over: 'The link has run out' };
export const NO: Record<No, string> = {
  forbidden: 'You are not an admin any more, so nothing changed.', gone: 'This request is not there any more. Nothing changed.', moved: 'This changed while you had it open. Nothing was saved. Look at how it stands now.', not_ready: 'Something is still missing. Nothing was saved.', too_long: 'One part is too long. Nothing was saved.',
  bad_table: 'One group on each line: its name, a comma, a whole number. Each group once, 40 at most. Nothing was saved.', no_totals: 'Leave out totals. A total can give a hidden group away. Nothing was saved.', dominant: 'Nearly all the men are in one group, so this table would tell the answer of any man who is known to be in it. Ask for wider groups, or do not release it. Nothing was saved.', overlaps: 'A group in this table is already released for this study with another number. Two different numbers can show who one man is. Nothing changed.', yours: 'You did the check. A different admin must release it.', no_reason: 'Write why, so the researcher knows. Nothing changed.'
};
const HIDDEN = 'Hidden, small group';
export const count = (n: number | null) => (n === null ? HIDDEN : `About ${n}`);
export const groups = (rows: { n: number | null }[]) => { const h = rows.filter((r) => r.n === null).length; return h ? `${h} of ${rows.length} groups are hidden.` : 'No group is hidden.'; };
export const stateOf = (r: Pick<Request, 'state' | 'late'>) => STATE[r.state === 'waiting' && r.late ? 'over' : r.state];
