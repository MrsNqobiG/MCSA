import type { No } from '$lib/server/sponsor-report';
/** F368: the plain words. ⟦COPY-UNREVIEWED⟧ */
export const NO: Record<No, string> = {
  forbidden: 'You are not an admin any more, so nothing changed.', gone: 'This changed while you had it open. Nothing was saved. Look at the list first.', own: 'You sent this one, so a different admin must decide. Nothing changed.',
  already: 'There is already a report for these months. Nothing was sent.', not_yet: 'Pick a quarter that is over. Nothing was sent.', small: 'Fewer than 10 men have joined, so there is nothing to send.', no_reason: 'Write why not first. Nothing changed.'
};
/** what a sponsor reads beside each total */
export const LINES = [['joined', 'Men who joined with your code'], ['sessions', 'Of them, men who had a session with a professional in these months'], ['huddles', 'Of them, men who came to a crew huddle in these months']] as const;
export const say = (n: number | null): string => (n === null ? 'Not shown' : `${n} or more`);
export const WHY_HIDDEN = '"Not shown" means that fewer than 10 men did it, or that fewer than 10 did not. It can be none.';
/** F399: men who joined before the huddle words were on the page are not in that total */
export const HUDDLES_FROM = 'Huddles are counted only for men who read that before they used your code.';
