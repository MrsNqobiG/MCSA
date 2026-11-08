// L128: a line removed from the app must not stay in what the presenter reads aloud or shows.
// HONESTY_REPORT.md is excluded on purpose: its §0 table quotes the removed lines as removed.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { REMOVED_LINES } from '../e2e/false-lines';

const DOCS = ['docs/submission/DEMO_SCRIPT.md', 'docs/submission/DEMO_PATHS.md', 'docs/submission/DECK_OUTLINE.md',
  'docs/submission/TECHNICAL_SUMMARY.md', 'docs/runbooks/demo-usb-rehearsal.md'];

describe('presenter documents carry no line the app no longer shows', () => {
  for (const doc of DOCS) {
    it(doc, () => {
      const text = fs.readFileSync(doc, 'utf8');
      for (const re of REMOVED_LINES) expect(text, `${doc} still quotes a removed line: ${re}`).not.toMatch(re);
    });
  }
  it('the script does not claim every section is unchanged and true', () => {
    expect(fs.readFileSync('docs/submission/DEMO_SCRIPT.md', 'utf8')).not.toMatch(/Sections 2–6 are unchanged and still true/);
  });
});
