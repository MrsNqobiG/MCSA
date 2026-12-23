import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** G46 (supervisor's review of PR 2): a page that sends nothing must never let a man think someone has seen his words. */
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const PROMISE = /pre-sorted for human care|A grootman will see this|We'll start a crew when|checks every link-up before|A verified professional answers within|did not make this call reviews your appeal/i;

describe('G46: demo pages promise nobody who is not there', () => {
  it('none of the six false lines is back in a page or its words', () => {
    const files = [...walk('src/routes'), ...walk('src/lib').filter((f) => !f.includes('/generated/')), ...walk('config')].filter((f) => /\.(svelte|js|ts|json)$/.test(f));
    expect(files.length).toBeGreaterThan(150);
    expect(files.filter((f) => PROMISE.test(fs.readFileSync(f, 'utf8')))).toEqual([]);
  });

  it('a page that offers help for heavy words keeps the offer after he sends', () => {
    // on this branch those pages really send, and one part holds the rule: HeavyOffer.svelte (proved in tests/e2e/demo-heavy-words.spec.ts)
    expect(fs.readFileSync('src/lib/look/HeavyOffer.svelte', 'utf8')).toContain('{#if heavy || stays}');
    for (const f of ['crews/[id]', 'crews/[id]/huddle', 'posts/[id]', 'pass-it-down', 'wins', 'wins/new', 'shoutouts', 'shoutouts/new', 'firesides/ritual']) expect(fs.readFileSync(`src/routes/${f}/+page.svelte`, 'utf8'), f).toMatch(/<HeavyOffer[ /]/);
    expect(fs.readFileSync('src/routes/messages/[id]/+page.svelte', 'utf8')).toContain('|| heavySent === id');
  });
});
