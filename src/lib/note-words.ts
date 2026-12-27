/** F352: what is said when a note can't be opened or saved. ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). */
export const NOTE_CLOSED: Record<string, string> = {
  none: 'There is nothing you can open here now.',
  held: 'You cannot open this now: your reads are held for review by an admin.',
  lockdown: 'You cannot open this now: reading is paused for every staff account (a security lockdown).',
  paused: 'You have opened the notes of many men in the last hour, so they are paused for you for now. Help requests are not affected. Try again later.',
  try_later: 'This could not be opened just now. Nothing was shown. Try again in a moment.'
};
export const NOTE_NOT_SAVED: Record<string, string> = {
  none: 'This note can\'t be written now. Nothing was saved. Your words are still below.',
  no_yes: 'He has taken his yes back, so nothing more can be written here. Nothing was saved. Your words are still below: keep them in your own practice records.',
  empty: 'Write something first. Nothing was saved.',
  too_long: 'One box is too long. Nothing was saved. Your words are still below.',
  moved: 'This note was changed in another window. Nothing was saved here. Your words are still below: copy them, then open the note again.'
};
export const NOTE_STATE: Record<string, string> = { none: 'No note yet', draft: 'A draft, not signed', signed: 'Signed and locked', no_yes: 'He hasn\'t said yes to notes', closed: 'Closed: he took his yes back' };
