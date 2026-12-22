import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/**
 * L153 — the operator's rule for third-party skills (tools prompt §0.5–0.6, §2; 8 Nov: "no hooks and the band off"):
 * only markdown goes in, with a record of its source, and nothing that adds a hook, a script, a network call or another
 * agent. A search cannot judge meaning, so a person still reads each new skill; this catches what a search can.
 */
const ROOT = '.claude/skills';
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const skills = fs.readdirSync(ROOT);
const files = walk(ROOT);
const text = files.filter((f) => f.endsWith('.md'));

describe('copied skill files', () => {
  it('holds the skills the operator approved, and no others', () => {
    expect(skills.sort()).toEqual(['differential-review', 'ponytail-audit', 'ponytail-review', 'sharp-edges', 'test-driven-development']);
  });
  it('holds markdown and licences only: no script, manifest, hook or asset', () => {
    for (const f of files) expect(path.basename(f), f).toMatch(/\.md$|^LICENSE$/);
    for (const f of files) expect(f).not.toMatch(/hooks|\.claude-plugin|agents[\\/]/);
  });
  for (const s of skills) {
    it(`${s} records its source commit and licence`, () => {
      const src = fs.readFileSync(path.join(ROOT, s, 'SOURCE.md'), 'utf8');
      expect(src).toMatch(/commit [0-9a-f]{10}/);
      expect(fs.existsSync(path.join(ROOT, s, 'LICENSE'))).toBe(true);
      expect(fs.readFileSync(path.join(ROOT, s, 'SKILL.md'), 'utf8')).toContain('**MCSA adaptation:**');
    });
  }
  it('nothing starts another agent, calls the network or installs anything', () => {
    const BANNED = /adversarial-modeler|sharp-edges-analyzer|issue-writer --|\bgh (pr|api|issue)\b|curl [^\n]*\||npm install|pip install|subagent_type|SessionStart/;
    for (const f of text) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(BANNED);
  });
  it('the review skills cannot write files', () => {
    for (const s of ['differential-review', 'sharp-edges', 'ponytail-review', 'ponytail-audit']) {
      const front = fs.readFileSync(path.join(ROOT, s, 'SKILL.md'), 'utf8').split('---')[1];
      expect(front).not.toMatch(/allowed-tools:[^\n]*\b(Write|Edit)\b/);
    }
  });
});
