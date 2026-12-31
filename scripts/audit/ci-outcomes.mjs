#!/usr/bin/env node
/**
 * ci-outcomes — L786. The last gate of a CI run: every step that must succeed did, by name. It replaces a fixed count of 55,
 * which had one to spare: one step could go missing unseen, and one step removed on purpose would have failed with no name.
 * What must be there is BOTH
 *   - MUST below: taking a step out of CI means taking it out of this list too, in plain sight; and
 *   - every step in ci.yml whose failure is held back (continue-on-error), so a new step counts from its first run.
 * Each job writes its steps' outcomes to OUTCOMES.txt in its own folder. FAILS on: a job or browser part with no such file, a
 * step it does not name or names twice, any outcome but "success", a held-back step with no id (its failure would show
 * nowhere), a job here that ci.yml no longer has, an engine with no part.
 * Usage: node scripts/audit/ci-outcomes.mjs <folder of artifacts> [workflow file]. Exit 0 = PASS, 1 = FAIL.
 */
import fs from 'node:fs';
import path from 'node:path';
import { ENGINES } from './e2e-parts.mjs';

/** job in ci.yml → its folder (browser parts have one each) and the steps that must have succeeded @type {Record<string, { dir?: string, steps: string[] }>} */
export const MUST = {
  'build-audit-test': { dir: 'ci-main', steps: ['install', 'depaudit', 'sbom', 'migrate', 'provision', 'seed', 'image', 'build', 'audits', 'formal', 'quality', 'trivy', 'trivy-image', 'tier1'] },
  drills: { dir: 'ci-drills', steps: ['install', 'fault', 'setup', 'load', 'gameday'] },
  scorecard: { dir: 'ci-scorecard', steps: ['scorecard'] },
  'e2e-browsers': { steps: ['install', 'setup', 'e2e'] }
};

/** The held-back steps of each job, and the browser parts. @param {string} yml */
export function fromWorkflow(yml) {
  const lines = yml.split('\n');
  /** @type {Record<string, string[]>} */ const jobs = {};
  /** @type {string[]} */ const nameless = [];
  let job = '', id = '', inJobs = false;
  for (const l of lines) {
    if (/^\S/.test(l)) inJobs = l.startsWith('jobs:');
    if (!inJobs) continue;
    const j = l.match(/^ {2}([\w-]+):\s*(#.*)?$/);
    if (j) { job = j[1]; jobs[job] = []; id = ''; continue; }
    if (/^ {6}- /.test(l)) id = '';
    const i = l.match(/^ {6}(?:- | {2})id: *([\w-]+)/);
    if (i) id = i[1];
    // the id is written first in this file; one written after it would be reported here, never missed
    if (/^ {6}(?:- | {2})continue-on-error: *(?!false\b)\S/.test(l)) { if (id) jobs[job].push(id); else nameless.push(job); }
  }
  const parts = [...yml.matchAll(/^ +- \{ project: ([\w-]+), part: (\d+), parts: (\d+) \}/gm)].map((m) => ({ engine: m[1], dir: `ci-${m[1]}-${m[2]}-of-${m[3]}` }));
  return { jobs, nameless, parts };
}

/** @param {string} dir a folder of artifacts @param {string} yml */
export function checkOutcomes(dir, yml) {
  /** @type {string[]} */ const fails = [];
  let steps = 0;
  const { jobs, nameless, parts } = fromWorkflow(yml);
  for (const j of nameless) fails.push(`${j}: a step has continue-on-error and no id before it, so its failure would show nowhere`);
  for (const j of Object.keys(MUST)) if (!(j in jobs)) fails.push(`${j}: ci.yml has no such job`);
  for (const e of ENGINES) if (!parts.some((p) => p.engine === e)) fails.push(`${e}: ci.yml has no browser part for it`);
  /** @param {string} folder @param {string[]} want */
  const look = (folder, want) => {
    /** @type {string} */ let text;
    try { text = fs.readFileSync(path.join(dir, folder, 'OUTCOMES.txt'), 'utf8'); } catch { fails.push(`${folder}: no OUTCOMES.txt, so nothing says how its steps ended`); return; }
    const said = text.split('\n').map((l) => l.match(/^([\w-]+): *(\S*)\s*$/)).filter((m) => m !== null);
    for (const w of want) {
      const got = said.filter((m) => m[1] === w).map((m) => m[2]);
      if (got.length === 1 && got[0] === 'success') steps++;
      else fails.push(`${folder}: ${w} ${got.length === 0 ? 'is not reported' : got.length > 1 ? `is reported ${got.length} times (${got.join(', ')})` : `ended in "${got[0] || 'nothing'}"`}`);
    }
    for (const m of said) if (!want.includes(m[1]) && m[2] !== 'success') fails.push(`${folder}: ${m[1]} ended in "${m[2] || 'nothing'}"`);
  };
  for (const [j, held] of Object.entries(jobs)) {
    const m = MUST[j], want = [...new Set([...(m?.steps ?? []), ...held])];
    if (!m) { if (held.length) fails.push(`${j}: holds back the failure of ${held.join(', ')}, and this check does not know where it writes that`); continue; }
    for (const folder of m.dir ? [m.dir] : parts.map((p) => p.dir)) look(folder, want);
  }
  return { fails, steps };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
  const { fails, steps } = checkOutcomes(process.argv[2] ?? '.', fs.readFileSync(process.argv[3] ?? path.join(ROOT, '.github/workflows/ci.yml'), 'utf8'));
  console.log(fails.length ? `FAIL ci-outcomes\n${fails.map((f) => `  ${f}`).join('\n')}` : `PASS ci-outcomes — all ${steps} steps that must succeed did, each by name`);
  process.exit(fails.length ? 1 : 0);
}
