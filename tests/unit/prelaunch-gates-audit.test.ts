// L713 — scripts/audit/prelaunch-gates.mjs fails on each seeded violation and passes on the clean manifest.
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(__dirname, '..', '..');
const AUDIT = path.join(root, 'scripts', 'audit', 'prelaunch-gates.mjs');
const clean = JSON.parse(fs.readFileSync(path.join(root, 'config', 'prelaunch-gates.v0.json'), 'utf8'));

function run(manifest: unknown, ...extra: string[]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gates-'));
  const f = path.join(dir, 'gates.json');
  fs.writeFileSync(f, typeof manifest === 'string' ? manifest : JSON.stringify(manifest));
  const r = spawnSync(process.execPath, [AUDIT, '--file', f, ...extra], { encoding: 'utf8', cwd: root });
  fs.rmSync(dir, { recursive: true, force: true });
  return { status: r.status, out: (r.stdout ?? '') + (r.stderr ?? '') };
}
const withGate = (patch: Record<string, unknown>, i = 0) => {
  const m = structuredClone(clean);
  m.gates[i] = { ...m.gates[i], ...patch };
  return m;
};

describe('prelaunch-gates audit', () => {
  it('passes on the committed manifest (default mode)', () => {
    const r = spawnSync(process.execPath, [AUDIT], { encoding: 'utf8', cwd: root });
    expect(r.status, r.stdout + r.stderr).toBe(0);
  });

  it('--production fails while any blocking gate is open (all are, today)', () => {
    const r = run(clean, '--production');
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/launch BLOCKED/);
  });

  it('--production passes only when every blocking gate carries a full signoff', () => {
    const m = structuredClone(clean);
    for (const g of m.gates) { g.signedOff = true; g.signoff = { by: 'Synthetic Signer', on: '2026-12-01', evidence: 'CLAUDE.md' }; }
    expect(run(m, '--production').status).toBe(0);
  });

  it('fails on a quote its source does not contain (an invented citation)', () => {
    const r = run(withGate({ source: { file: 'CLAUDE.md', quote: 'HPCSA Booklet 99 requires a fourteen-year hold' } }));
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/quote not found/);
  });

  it('fails on a source file that does not exist (Gemini cited config/help-lines.v0.json)', () => {
    const r = run(withGate({ source: { file: 'config/help-lines.v0.json', quote: 'two-person human dial checks' } }));
    expect(r.out).toMatch(/source file does not exist/);
  });

  it('fails on a signoff with no person, a future date, or missing evidence', () => {
    expect(run(withGate({ signedOff: true, signoff: { on: '2026-12-01', evidence: 'CLAUDE.md' } })).out).toMatch(/no signoff\.by/);
    expect(run(withGate({ signedOff: true, signoff: { by: 'X', on: '2999-01-01', evidence: 'CLAUDE.md' } })).out).toMatch(/not in the future/);
    expect(run(withGate({ signedOff: true, signoff: { by: 'X', on: '2026-12-01', evidence: 'nope/missing.md' } })).out).toMatch(/evidence/);
    expect(run(withGate({ signedOff: false, signoff: { by: 'X' } })).out).toMatch(/signedOff is not true/);
  });

  it('fails on a duplicate id, a bad id, or a missing field', () => {
    const dup = structuredClone(clean);
    dup.gates[1].id = dup.gates[0].id;
    expect(run(dup).out).toMatch(/duplicate id/);
    expect(run(withGate({ id: 'g-12-3 Bad' })).out).toMatch(/kebab-case/);
    expect(run(withGate({ owner: '' })).out).toMatch(/owner missing/);
    expect(run(withGate({ blockingForProduction: 'yes' })).out).toMatch(/true or false/);
  });

  it("fails on Gemini's batch-28 manifest as written (no sources)", () => {
    const gemini = {
      version: 'v0',
      gates: [{ id: 'g-12-4', group: 'Design stop', code: '§12.4', owner: 'Two Independent Human Checkers (AD-07)', title: 'Two-person human dial checks on every crisis helpline number in config/help-lines.v0.json', status: 'PENDING', blockingForProduction: true, signedOff: false }]
    };
    const r = run(gemini);
    expect(r.status).toBe(1);
    expect(r.out).toMatch(/kebab-case|source \{file, quote\} missing/);
  });

  it('fails on unreadable JSON and on an empty list', () => {
    expect(run('{ not json').status).toBe(1);
    expect(run({ gates: [] }).out).toMatch(/empty/);
  });

  // L1013: the list may say who has signed; it may not shrink, or soften what must be signed
  it('fails when a gate goes missing, stops blocking, or says something else', () => {
    const one = structuredClone(clean);
    one.gates = [{ ...one.gates[0], signedOff: true, signoff: { by: 'Synthetic Signer', on: '2026-12-01', evidence: 'CLAUDE.md' } }];
    expect(run(one, '--production')).toMatchObject({ status: 1, out: expect.stringMatching(/pentest: this gate is missing/) });
    const soft = structuredClone(clean);
    for (const g of soft.gates) g.blockingForProduction = false;
    expect(run(soft, '--production')).toMatchObject({ status: 1, out: expect.stringMatching(/pia: this gate must block production/) });
    expect(run(withGate({ title: 'A note about privacy' }))).toMatchObject({ status: 1, out: expect.stringMatching(/title says something else/) });
    expect(run(withGate({ source: { file: 'config/prelaunch-gates.v0.json', quote: clean.gates[0].title } }))).toMatchObject({ status: 1, out: expect.stringMatching(/must cite/) });
    const more = structuredClone(clean);
    more.gates.push({ ...more.gates[0], id: 'one-more' });
    expect(run(more)).toMatchObject({ status: 1, out: expect.stringMatching(/one-more: a new gate/) });
  });
  it('fails on a day that does not exist, and on evidence that proves nothing', () => {
    const signed = (over: object) => run(withGate({ signedOff: true, signoff: { by: 'X', on: '2026-12-01', evidence: 'CLAUDE.md', ...over } })).out;
    expect(signed({ on: '2026-02-31' })).toMatch(/real day/);
    for (const evidence of ['config/prelaunch-gates.v0.json', '../outside.md', 'docs', '/etc/hostname']) expect(signed({ evidence }), evidence).toMatch(/evidence must name a file/);
  });
});
