import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import firesides from '../../config/firesides.v0.json';
import moderation from '../../config/moderation.v0.json';
import { find, parts } from '../../src/lib/server/moderator-rules';

/** MD-19 (L1152): the page shows the app's own rules and the whole runbook, as plain words. */
describe('rules for moderators', () => {
  const all = parts.flatMap((p) => p.lines.map((l) => l.text));
  it('holds every house rule, every removal line and every part of the runbook', () => {
    for (const r of firesides.houseRules) expect(all).toContain(r);
    for (const r of moderation.rules) expect(all.some((t) => t.endsWith(r.words)), r.id).toBe(true);
    const md = fs.readFileSync('docs/runbooks/moderator.md', 'utf8').split(/^## /m).slice(1).join('\n');
    expect(parts.filter((p) => p.draft).map((p) => p.title)).toEqual(['What you see, and where', 'Reading distressing content aloud', 'What you never do', 'When something goes wrong']);
    expect(all.length - firesides.houseRules.length - moderation.rules.length).toBe(md.split('\n').filter((l) => l.trim()).length - 4); // no line of it is lost
    expect(all.join('\n')).not.toMatch(/\*\*|`|^#/m);
  });
  it('finds by any words, and says nothing when there is nothing', () => {
    expect(find('HEADPHONES').map((p) => p.title)).toEqual(['Reading distressing content aloud']);
    expect(find('house rules')[0].lines).toHaveLength(firesides.houseRules.length);
    expect(find('  ')).toBe(parts); expect(find('zebra')).toEqual([]);
  });
});
