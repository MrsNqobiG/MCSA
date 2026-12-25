import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import cfg from '../../config/grootman-rules.v0.json';
import { changedSince, DID, RULES } from '../../src/lib/server/grootman-rules';

/** F158 (GM-27, GM-31). The words he said he read are held to their version: change them, raise it, and say what changed. */
const READ_AS: Record<number, string> = { 1: 'fbe9ce5a3d01a353' };
describe('grootman rules', () => {
  it('the rules and their version move together, and every later version says what changed', () => {
    expect(READ_AS[cfg.version], 'the rules changed: raise `version`, add its line in `changed`, and add its hash here').toBe(createHash('sha256').update(JSON.stringify(cfg.rules)).digest('hex').slice(0, 16));
    for (let v = 2; v <= cfg.version; v++) expect((cfg.changed as Record<string, string>)[v], `version ${v}`).toMatch(/\S/);
  });
  it('he is told every change since the version he read, oldest first', () => {
    const lines = { 1: 'fbe9ce5a3d01a353', 2: 'Two.', 3: 'Three.' };
    expect(changedSince(1, 3, lines)).toEqual(['Two.', 'Three.']);
    expect(changedSince(2, 3, lines)).toEqual(['Three.']);
    expect(changedSince(3, 3, lines)).toEqual([]);
  });
  it('what is open or not in the app is never shown as a rule, and no builder note reaches him', () => {
    const rules = JSON.stringify(RULES.rules);
    expect(rules).not.toMatch(/paid|background check|training|\{most\}/i);
    expect(JSON.stringify(RULES)).not.toMatch(/⟦|OPEN|§|GM-\d/);
    expect(rules).toContain('at most 3 men');
  });
  it('the log\'s words name nobody and guess nothing', () => { for (const w of Object.values(DID)) expect(w).toMatch(/^You /); });
});
