import type { No, Status } from '$lib/server/partners';
/** F268: the plain words for a partner's listing. ⟦COPY-UNREVIEWED⟧ */
export const STATE: Record<Status, string> = { draft: 'Draft. Men do not see it', waiting: 'Sent. An admin checks it', returned: 'Sent back with a note', live: 'Live. Men can see it', off: 'Taken off. Men do not see it' };
export const NO: Record<No, string> = {
  forbidden: 'You are not an admin any more, so nothing changed.', gone: 'This is not there any more. Nothing changed.', moved: 'This changed while you had it open. Nothing was saved. Open it again and look at it first.',
  no_name: 'Write the name men will see. Nothing was saved.', too_long: 'One part is too long. Nothing was saved.', leads_out: 'Leave out phone numbers, links, email addresses and other apps. Nothing was saved.',
  not_ready: 'Something is still missing. Nothing was sent.', words_changed: 'The words changed while you had them open. Read them again first.', no_check: 'Write how you checked who this is. Nothing changed.', no_body_check: 'A body is named. Write how you checked with it. Nothing changed.',
  no_note: 'Write why, so the partner can read it. Nothing changed.', too_many: 'Too many links are open. Close one first. No link was made.', used: 'Somebody has used this link already. Nothing changed. Ask the admin who sent it for a new one.',
  over: 'This link does not work any more. Nothing changed. Ask the admin who sent it for a new one.', unknown: 'We do not know this link. Copy the whole link and open it again.', staff: 'You have a staff role here, so you can\'t be a community partner with this account. Nothing changed.',
  banned: 'You can\'t take part for now, so you can\'t be a partner. Nothing changed.', already: 'You are a community partner here already. Nothing changed.'
};
export const DOWN = 'MCSA could not save that. Open the page again to see if it went through.';
