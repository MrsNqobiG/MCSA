import type { No } from '$lib/server/studies';
/** F270: the plain words an admin reads. ⟦COPY-UNREVIEWED⟧ */
export const STATE = { draft: 'Draft. Men do not see it', open: 'Open. Men can join', closed: 'Closed. Nobody can join' };
export const NO: Record<No, string> = {
  forbidden: 'You are not an admin any more, so nothing changed.', gone: 'This study is not there any more. Nothing changed.', moved: 'This changed while you had it open. Nothing was saved. Open it again and look at it first.', no_title: 'Give it a name men understand. Nothing was saved.', too_long: 'One part is too long. Nothing was saved.',
  leads_out: 'Leave out phone numbers, links, email addresses and other apps. Nothing was saved.', not_ready: 'Something is still missing. Nothing changed.', no_check: 'Write how you checked the approval. Nothing changed.', yours: 'You wrote or changed this. A different admin must open it.', past: 'Choose a time that is still to come. Nothing was saved.', banned: 'Nothing was saved.', staff: 'Nothing was saved.'
};
export const DOWN = 'MCSA could not save that. Open the page again to see if it went through.';
