/** F387 (BM-16, MD-28): the words round a question for a live talk. ⟦COPY-UNREVIEWED⟧ `help` is ⟦CLINICIAN-UNSIGNED⟧: docs/quality/signoff/items/clinician/MD-28.md */
/** a man a talk (a stand-in), and how long one is */
export const MOST = 3, LETTERS = 300;
export const HELD = { person: 'It names or points to somebody', topic: 'It is not about this talk', same: 'Another man asked the same', rules: 'It breaks the rules of MCSA' } as const;
export type Held = keyof typeof HELD;
export const HELP_WORDS = 'A person at MCSA read your question. It sounds like you may be carrying something heavy. You don’t have to wait for the talk: you can speak to somebody now.';
export const NO: Record<string, string> = {
  empty: 'Write your question first.', long: `Make it shorter: ${LETTERS} letters at most.`, leads_out: 'Leave out phone numbers, links, email addresses and other apps.',
  closed: 'This talk takes no more questions.', most: 'You have sent three questions for this talk. Take one back to send another.', own: 'This is your own talk.'
};
