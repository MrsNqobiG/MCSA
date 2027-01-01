import { describe, expect, it } from 'vitest';
import { proSteps } from '../../src/lib/pro-joining.js';

/** F330: nothing on the server says the council was phoned, whichever way the decision went, so his screen never says it was. */
const at = (status: string, submittedAt: string | null = '2026-12-01T08:00:00.000Z') => proSteps({ status, submittedAt, attached: ['certificate', 'id_document', 'proof_of_practice'] });
const FILLED = 'var(--t-text)';
describe('the steps of "Verification status"', () => {
  it.each([['declined', 'Not approved', 'You were not approved'], ['verified', 'Verified', 'You are verified']])('%s: a person decided, and no call to the council is claimed', (status, head, line) => {
    const s = at(status); expect(s.head).toBe(head); expect(s.steps.at(-1)).toMatchObject({ title: 'Decision', sub: line, dot: FILLED });
    expect(JSON.stringify(s.steps)).not.toMatch(/council|registration/i);
  });
  it.each([['before it is sent', null], ['while a person reads it', '2026-12-01T08:00:00.000Z']])('%s the check is named as still to come', (_, sent) => {
    const check = at('pending', sent).steps.find((x) => x.title === 'Registration check')!; expect(check.sub).toMatch(/council/); expect(check.dot).not.toBe(FILLED);
  });
});
