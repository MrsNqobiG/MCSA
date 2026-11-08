// L125 (E-119): the demo database must hold the seeded demo accounts only, so A22 lists only the seeded experts.
import { describe, it, expect } from 'vitest';
import { assessDemoDb } from '../../tools/demo-preflight.mjs';

type Row = { handle: string; role: string; expert_status: string; source: string; on_call: boolean };
const seed: Row[] = [
  { handle: 'Dr_Mokoena_demo', role: 'expert', expert_status: 'verified', source: 'seed-demo', on_call: true },
  { handle: 'Dr_Ndlovu_demo', role: 'expert', expert_status: 'verified', source: 'seed-demo', on_call: true },
  { handle: 'Mod_demo', role: 'moderator', expert_status: 'none', source: 'seed-demo', on_call: false },
  { handle: 'Thabo_demo', role: 'member', expert_status: 'none', source: 'seed-demo', on_call: false },
];

describe('demo preflight (E-119)', () => {
  it('a freshly seeded database passes', () => {
    expect(assessDemoDb(seed)).toEqual({ ok: true, problems: [], warnings: [] });
  });
  it('a verified expert the seed did not create fails: he would show on A22', () => {
    const r = assessDemoDb([...seed, { handle: 'ex_ab12', role: 'expert', expert_status: 'verified', source: 'app', on_call: false }]);
    expect(r.ok).toBe(false);
    expect(r.problems.join(' ')).toMatch(/ex_ab12.*A22/);
  });
  it('a non-seed account on the on-call roster fails: a demo alert could go to it', () => {
    const r = assessDemoDb([...seed, { handle: 'mod_x', role: 'moderator', expert_status: 'none', source: 'app', on_call: true }]);
    expect(r.ok).toBe(false);
    expect(r.problems.join(' ')).toMatch(/mod_x.*on-call/);
  });
  it('a pending expert or a test member is a warning, not a failure', () => {
    const r = assessDemoDb([...seed, { handle: 'm_1', role: 'member', expert_status: 'none', source: 'app', on_call: false },
      { handle: 'ex_p', role: 'expert', expert_status: 'pending', source: 'app', on_call: false }]);
    expect(r.ok).toBe(true);
    expect(r.warnings.length).toBe(1);
    expect(r.warnings[0]).toMatch(/2 account/);
  });
  it('a database with no seeded experts fails: nobody could claim a help request', () => {
    const r = assessDemoDb(seed.filter((s) => s.role !== 'expert'));
    expect(r.ok).toBe(false);
    expect(r.problems.join(' ')).toMatch(/seed-demo/);
  });
});
