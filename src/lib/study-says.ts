import type { No } from '$lib/server/studies';
import type { NoFinding } from '$lib/server/study-findings';
import type { NoLetter } from '$lib/server/study-letter';
import type { NoQuestion } from '$lib/server/study-questions';
/** F270: the plain words an admin reads. ⟦COPY-UNREVIEWED⟧ */
export const STATE = { draft: 'Draft. Men do not see it', open: 'Open. Men can join', closed: 'Closed. Nobody can join' };
export const NO: Record<No, string> = {
  forbidden: 'You are not an admin any more, so nothing changed.', gone: 'This study is not there any more. Nothing changed.', moved: 'This changed while you had it open. Nothing was saved. Open it again and look at it first.', no_title: 'Give it a name men understand. Nothing was saved.', too_long: 'One part is too long. Nothing was saved.',
  leads_out: 'Leave out phone numbers, links, email addresses and other apps. Nothing was saved.', not_ready: 'Something is still missing. Nothing changed.', no_check: 'Write how you checked the approval. Nothing changed.', no_letter: 'The ethics letter is not here yet. Nothing changed.', not_read: 'Open the ethics letter first, then come back. Nothing changed.', yours: 'You wrote or changed this. A different admin must open it.', past: 'Choose a time that is still to come. Nothing was saved.', banned: 'Nothing was saved.', staff: 'Nothing was saved.'
};
/** F400 (RS-02) */
export const NO_LETTER: Record<NoLetter, string> = {
  forbidden: 'You are not an admin any more, so nothing changed.', moved: 'This changed while you had it open. Nothing was saved. Open it again and look at it first.', no_file: 'Choose the letter first. Nothing was saved.',
  too_big: 'That file is bigger than 900 kB. Save a smaller copy and choose that one. Nothing was saved.', wrong_kind: 'That is not a PDF, JPG or PNG. Nothing was saved.'
};
/** the research programme's questions, in plain words */
export const RESEARCH: Record<string, string> = {
  R1: 'How long it takes a man to reach a person', R2: 'How many men who are sent on to a service get there, and come back', R3: 'If crews, rallies and grootmen go together with feeling better', R4: 'If men become more willing to ask for help',
  R5: 'How men look for help with little or no signal', R6: 'Who MCSA reaches, and who it does not', R7: 'What men value, and why they leave'
};
/** F272 (ST-14) */
export const NO_FINDING: Record<NoFinding, string> = {
  forbidden: 'You are not an admin any more, so nothing changed.', gone: 'This changed while you had it open. Nothing was saved. Look at the list first.', missing: 'Write both: what was found, and what changed. Nothing was saved.', too_long: 'That is too long. Nothing was saved.',
  leads_out: 'Leave out phone numbers, links, email addresses and other apps. Nothing was saved.', quarter: 'Choose a quarter from the list. Nothing was saved.', small: 'Leave out any number under 10 about men. Nothing was saved.', twice: 'There is already one for that quarter. Delete it first if it is wrong.',
  yours: 'You wrote this, so a different admin must show it.', few: 'Fewer than 10 men are in this study, so nothing about it can be shown.', not_sure: 'Tick the box first. Nothing changed.'
};
/** F395 (ST-26) */
export const NO_QUESTION: Record<NoQuestion, string> = {
  forbidden: NO.forbidden, moved: NO.moved, no_ask: 'There are answers with no question. Nothing was saved.', few_answers: 'Give each question at least two answers, one on each line. Nothing was saved.',
  many_answers: 'Six answers is the most for one question. Nothing was saved.', same_answer: 'The same answer is there twice. Nothing was saved.', too_long: 'A question can be 140 letters long, and an answer 60. Nothing was saved.', leads_out: NO.leads_out, bad_time: 'Choose a time from the list. Nothing was saved.'
};
export const quarterName = (q: string) => `${['January to March', 'April to June', 'July to September', 'October to December'][Number(q.slice(-1)) - 1]} ${q.slice(0, 4)}`;
export const DOWN = 'MCSA could not save that. Open the page again to see if it went through.';
