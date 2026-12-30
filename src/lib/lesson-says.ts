import topics from '../../config/sensitive-lessons.v0.json';
/** F263: one list for every tick. ⟦CLINICIAN-UNSIGNED⟧ */
export const SENSITIVE = topics.says;
/** F245: the plain words for a lesson's state and for each no. ⟦COPY-UNREVIEWED⟧ */
export const STATE: Record<string, string> = { draft: 'Draft', waiting: 'Waiting for a second look', returned: 'Sent back with a note', approved: 'Approved. An admin looks at it next', live: 'Live. Men can read it' };
export const SAID: Record<string, string> = { approved: 'Approved', returned: 'Sent back', published: 'Published', taken_down: 'Taken down', marked: 'Marked as sensitive' };
export const NO: Record<string, string> = {
  gone: 'This lesson is not there any more.', moved: 'This lesson changed while you had it open. Nothing was saved. Open it again and look at it first.', bad_blank: 'In a goal, square brackets are only for [number], [day] and [aim], each at most once. Nothing was saved.', no_title: 'Give it a name. Nothing was saved.', too_long: 'One part is too long. Nothing was saved.',
  leads_out: 'Leave out phone numbers, links, email addresses and other apps, except under Sources. Nothing was saved.', too_many: 'You have the most lessons you can keep. Delete a draft first.', no_words: 'Write the lesson before you send it.', no_sources: 'Say where this comes from before you send it.',
  no_partner: 'Name the partner. Nothing was saved.', yours: 'You wrote this. Another professional must look at it.', no_note: 'Write what must change, so he can fix it.', sensitive: 'This one is marked sensitive. A clinician must look at it first, and the app has no way to record that yet.',
  numbers: 'Look at the numbers listed, and tick the box if none of them is a number to call for help. If one is, send the lesson back.', no_down_note: 'Write why you take it down. It is still live.', not_listed: 'Your listing must be live before you write a lesson. Nothing was saved.'
};
