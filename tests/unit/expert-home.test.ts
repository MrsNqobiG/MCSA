// L435 — professional home: the same gates as /expert, counts from the shared staffSummary, and NO crisis-path control
// (claim, view, progress, on call) on this page: those stay on /expert (session A). Static checks; render is in a11y.spec.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const server = fs.readFileSync('src/routes/expert/home/+page.server.ts', 'utf8');
const page = fs.readFileSync('src/routes/expert/home/+page.svelte', 'utf8');

describe('professional home', () => {
  it('has the same gates as /expert: pending expert to the E3 wall, verified expert role, no-store', () => {
    expect(server).toMatch(/isPendingExpert\(locals\.session\)\) throw redirect\(303, '\/\?screen=pro3'\)/);
    expect(server).toMatch(/requireStaff\(locals, \['expert'\]/);
    expect(server).toContain("'cache-control': 'no-store'");
  });
  it('reads counts through the shared staffSummary (no copied crisis query)', () => {
    expect(server).toContain('staffSummary(me)');
    expect(server).not.toMatch(/crisis_tickets|getPool/);
  });
  it('has no crisis-path control: no form, no action, nothing that claims, views or changes on call', () => {
    expect(server).not.toMatch(/export const actions/);
    expect(page).not.toMatch(/<form|method="POST"|\?\/claim|\?\/view|\?\/progress|\?\/oncall/);
  });
  it('help first; tokens only', () => {
    expect(page.indexOf('<HelpLink')).toBeLessThan(page.indexOf('<main'));
    expect(page).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
