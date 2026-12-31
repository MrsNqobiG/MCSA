// L949, fifteenth review, defect 7: after another man came on the same open page, the last man's Crisis-features switch still counted. A SOURCE check, not behaviour: no way was
// found in a browser to reach this code (after a log-out that MCSA did not answer, the panel covers the page until it loads again), so it is a second safety only.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
const app = readFileSync('src/lib/MockupApp.svelte', 'utf8'), line = (start: string) => app.split('\n').find((l) => l.trim().startsWith(start)) ?? '';

it('for the next man nothing of the last one\'s switch is left: his no, its reference, and his press', () => {
  const forget = line('function forgetHim()'); for (const part of ['setNo(0);', 'delete lastMove.crisis_features;', "triedWho = '';", 'triedAt = [-Infinity, 0];', 'keptAsk.clear();', 'older.stop()']) expect(forget, part).toContain(part);
  expect(app).toMatch(/if \(myHandle && myHandle\.toLowerCase\(\) !== String\(me\.handle \?\? ''\)\.toLowerCase\(\)\) \{[^}]*forgetHim\(\);/); expect(app).toMatch(/signedIn = true; knownOut = false;[^\n]*\n\s*forgetHim\(\);/);
});
it('his yes, answered after somebody else has come, changes nothing here', () => {
  const taken = app.slice(app.indexOf('function yesTaken(body)'), app.indexOf('function yesTaken(body)') + 900), check = taken.indexOf('body.queuedBy.toLowerCase() !== myHandle.toLowerCase()) return;');
  expect(check).toBeGreaterThan(0); expect(taken.indexOf('yeses++')).toBeGreaterThan(check); expect(taken.indexOf('consents:')).toBeGreaterThan(check);
});
