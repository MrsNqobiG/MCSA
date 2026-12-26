/** F245: the plain words for a lesson's state and for each no. ⟦COPY-UNREVIEWED⟧ */
export const STATE: Record<string, string> = { draft: 'Draft', waiting: 'Waiting for a second look', returned: 'Sent back with a note', approved: 'Approved. An admin looks at it next', live: 'Live. Men can read it' };
export const SAID: Record<string, string> = { approved: 'Approved', returned: 'Sent back', published: 'Published' };
export const NO: Record<string, string> = {
  gone: 'This lesson is not there any more.', moved: 'This lesson changed while you had it open. Nothing was saved. Open it again and look at it first.', no_title: 'Give it a name. Nothing was saved.', too_long: 'One part is too long. Nothing was saved.',
  leads_out: 'Leave out phone numbers, links, email addresses and other apps, except under Sources. Nothing was saved.', too_many: 'You have the most lessons you can keep. Delete a draft first.', no_words: 'Write the lesson before you send it.', no_sources: 'Say where this comes from before you send it.',
  no_partner: 'Name the partner. Nothing was saved.', yours: 'You wrote this. Another professional must look at it.', no_note: 'Write what must change, so he can fix it.', sensitive: 'This one is marked sensitive. A clinician must look at it first, and the app has no way to record that yet.'
};
