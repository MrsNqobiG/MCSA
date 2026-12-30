/** F440 (GM-22): the same words for the man and his grootman. A pause is only a pause: never a word about failing, and no comparison. ⟦COPY-UNREVIEWED⟧ */
export const STANDS = {
  going: { his: 'You are busy with it.', him: 'He is busy with it.' },
  paused: { his: 'You are resting it for now.', him: 'He is resting it for now. That is his call.' },
  reached: { his: 'You got there.', him: 'He got there.' }
} as const;
export const daysWord = (n: number) => (n === 1 ? '1 day showed up so far' : `${n} days showed up so far`);
