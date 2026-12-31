import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { measuredBy, SOURCES } from '../../tools/monitoring-sources.mjs';
import { DETECTOR_NAMES } from '../../src/lib/server/monitor-core.js';

/** docs/demo/monitoring-report.md is quoted to judges. It has to be the tool's own words, about the code and the settings of today, and to name what it did not test. */
const read = (f: string) => readFileSync(f, 'utf8'), report = read('docs/demo/monitoring-report.md');
it('it measured the detectors, the settings and the faults as they are now, on a commit that can be found', () => {
  expect(report, 'run node tools/fault-inject.mjs on a disposable database again, and commit what it writes').toContain(`\`${measuredBy(process.cwd())}\``);
  expect(report).toMatch(/^Measured \d{4}-\d\d-\d\d · (in CI|on a developer machine, not in CI), on top of commit `[0-9a-f]{7}`/m);
});
it('what the detectors take from another file of ours is counted as part of what was measured', () => {
  const taken = [...read('src/lib/server/monitor-core.js').matchAll(/^import .* from '(\.[^']+)';/gm)].map((m) => new URL(m[1], 'file:///src/lib/server/').pathname.slice(1));
  expect(taken).toContain('src/lib/help-queue-age.js'); expect(taken.filter((f) => !SOURCES.includes(f))).toEqual([]);
});
it('each detector it lists either has a fault of its own there or is named as having none; the ones with false positives as their only evidence are named too', () => {
  const measured = DETECTOR_NAMES.filter((d) => report.includes(`| \`${d}\` |`)), faults = report.slice(report.indexOf('| Injected fault'), report.indexOf('Time-to-detect')), limits = report.split('\n').find((l) => l.includes('have no injected fault of their own'))!;
  const [none, only] = limits.split('have no injected fault of their own'), own = (d: string) => new RegExp(`^\\| [^|]+ \\| \`${d}\` \\|`, 'm').test(faults);
  expect(measured.length).toBeGreaterThan(15); expect(measured.filter((d) => own(d) === none.includes(`\`${d}\``))).toEqual([]);
  expect(measured.filter((d) => only.split('false-positive count')[0].includes(`\`${d}\``))).toEqual(['alerts_undelivered', 'background_failures', 'load_shedding', 'app_shed', 'help_card_not_refreshed', 'help_waited_a_day'].filter((d) => measured.includes(d)));
  expect(limits).toContain('`detector_blind` is not measured here at all');
});
it('the documents that quote it say the same count, day and place', () => {
  const day = /^Measured \d{4}-(\d\d)-(\d\d)/m.exec(report)!, month = new Date(`2000-${day[1]}-01`).toLocaleString('en', { month: 'long', timeZone: 'UTC' }), date = `${Number(day[2])} ${month}`;
  const n = report.split('\n').filter((l) => /^\|.*\| yes \|/.test(l)).length; expect(n).toBeGreaterThan(5);
  for (const f of ['DECK_OUTLINE', 'DEMO_SCRIPT', 'HONESTY_REPORT', 'TECHNICAL_SUMMARY']) { const doc = read(`docs/submission/${f}.md`), lines = doc.split('\n').filter((l) => new RegExp(`${n} of ${n}`).test(l) && /developer machine/.test(l)); expect(lines.length, f).toBeGreaterThan(0); for (const l of lines) expect(l, f).toMatch(new RegExp(`${date}|${date.slice(0, date.indexOf(' ') + 4)}\\b`)); }
});
