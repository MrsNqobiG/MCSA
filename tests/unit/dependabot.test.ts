import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L929 (operator via supervisor, 8 Dec 2026): Dependabot proposes updates for npm, GitHub Actions and the Docker base
 * image, grouped and weekly; every update goes through CI and the normal merge rules — nothing auto-merges. The base
 * image is pinned by digest, so an update is a visible PR, never a silent re-tag.
 */
describe('dependency updates (L929)', () => {
  const cfg = fs.readFileSync('.github/dependabot.yml', 'utf8').replace(/^\s*#.*$/gm, ''); // settings, not comments

  it('covers npm, github-actions and docker, each grouped and on a weekly schedule', () => {
    for (const eco of ['npm', 'github-actions', 'docker']) {
      const block = new RegExp(`- package-ecosystem: ${eco}\\n([\\s\\S]*?)(?=\\n {2}- package-ecosystem:|$)`).exec(cfg)?.[1] ?? '';
      expect(block, eco).toMatch(/interval: weekly/);
      expect(block, eco).toMatch(/\n {4}groups:/);
    }
  });

  it('nothing auto-merges: no auto-merge setting, and no workflow merges or approves a PR', () => {
    expect(cfg).not.toMatch(/auto-?merge/i);
    for (const f of fs.readdirSync('.github/workflows')) {
      const wf = fs.readFileSync(`.github/workflows/${f}`, 'utf8');
      expect(wf, f).not.toMatch(/gh pr merge|gh pr review --approve|--auto\b|auto-?merge|dependabot\/fetch-metadata/i);
    }
  });

  it('every FROM in the Dockerfile is pinned by sha256 digest', () => {
    const froms = fs.readFileSync('Dockerfile', 'utf8').split('\n').filter((l) => /^FROM\s/.test(l));
    expect(froms.length).toBeGreaterThan(0);
    for (const l of froms) expect(l).toMatch(/^FROM \S+@sha256:[0-9a-f]{64}(\s|$)/);
  });
});
