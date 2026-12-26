import type { No } from '$lib/server/studies';
import type { NoFinding } from '$lib/server/study-findings';
/** F270: the plain words an admin reads. ⟦COPY-UNREVIEWED⟧ */
export const STATE = { draft: 'Draft. Men do not see it', open: 'Open. Men can join', closed: 'Closed. Nobody can join' };
export const NO: Record<No, string> = {
  forbidden: 'You are not an admin any more, so nothing changed.', gone: 'This study is not there any more. Nothing changed.', moved: 'This changed while you had it open. Nothing was saved. Open it again and look at it first.', no_title: 'Give it a name men understand. Nothing was saved.', too_long: 'One part is too long. Nothing was saved.',
  leads_out: 'Leave out phone numbers, links, email addresses and other apps. Nothing was saved.', not_ready: 'Something is still missing. Nothing changed.', no_check: 'Write how you checked the approval. Nothing changed.', yours: 'You wrote or changed this. A different admin must open it.', past: 'Choose a time that is still to come. Nothing was saved.', banned: 'Nothing was saved.', staff: 'Nothing was saved.'
};
/** F272 (ST-14) */
export const NO_FINDING: Record<NoFinding, string> = {
  forbidden: 'You are not an admin any more, so nothing changed.', gone: 'This changed while you had it open. Nothing was saved. Look at the list first.', missing: 'Write both: what was found, and what changed. Nothing was saved.', too_long: 'That is too long. Nothing was saved.',
  leads_out: 'Leave out phone numbers, links, email addresses and other apps. Nothing was saved.', quarter: 'Choose a quarter from the list. Nothing was saved.', small: 'Leave out any number under 10 about men. Nothing was saved.', twice: 'There is already one for that quarter. Delete it first if it is wrong.',
  yours: 'You wrote this, so a different admin must show it.', few: 'Fewer than 10 men are in this study, so nothing about it can be shown.', not_sure: 'Tick the box first. Nothing changed.'
};
export const quarterName = (q: string) => `${['January to March', 'April to June', 'July to September', 'October to December'][Number(q.slice(-1)) - 1]} ${q.slice(0, 4)}`;
export const DOWN = 'MCSA could not save that. Open the page again to see if it went through.';
