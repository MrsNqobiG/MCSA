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

  it('a demo page that offers help for heavy words keeps the offer after he sends', () => {
    for (const f of ['crews/[id]', 'crews/[id]/huddle', 'posts/[id]', 'pass-it-down', 'wins']) expect(fs.readFileSync(`src/routes/${f}/+page.svelte`, 'utf8'), f).toContain('heavySent ||= hasHeavyWordsInText(');
  });
});
