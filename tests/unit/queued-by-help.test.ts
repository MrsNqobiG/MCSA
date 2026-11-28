import { describe, it, expect } from 'vitest';
import { NOT_YOURS } from '../../src/lib/server/queued-by';

/**
 * L903b: the crisis route returns the shared NOT_YOURS body, which the Semgrep rule mcsa-crisis-response-carries-help
 * allows by name (scripts/semgrep/help-never-gated.yml). That allowance is only safe while NOT_YOURS points at the help
 * card, so this pins it: a refusal on the crisis path always carries the help pointer.
 */
describe('NOT_YOURS (the crisis route refusal for a request queued by someone else)', () => {
  it('carries the help pointer', () => {
    expect(NOT_YOURS).toMatchObject({ ok: false, helpUrl: '/help' });
  });
});
