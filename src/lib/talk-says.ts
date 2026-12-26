/** F246: the plain words for a live talk's state and for each no. ⟦COPY-UNREVIEWED⟧ */
export const TALK: Record<string, string> = { proposed: 'Waiting for an admin', returned: 'Sent back with a note', scheduled: 'It has a time', live: 'On now', over: 'It is over', off: 'Called off' };
export const NO: Record<string, string> = {
  leads_out: 'Leave out phone numbers, links, email addresses and other apps: men join through the page an admin adds. Nothing was sent.', too_many: 'Five of your talks are waiting already. Take one back first.', past: 'It must start later than now.',
  gone: 'That talk has changed or is gone. Nothing was changed here.', no_note: 'Say why in a few words. Nothing changed.'
};
