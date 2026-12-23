import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import how from '../../config/man-power-how.v0.json';
import more from '../../config/better-man-more.v0.json';
import dm from '../../config/dm.v0.json';
import { load } from '../../src/routes/profile/man-power/how/+page.server';

const page = (r: string) => fs.readFileSync(`src/routes/${r}/+page.svelte`, 'utf8');

describe('G45: recovered pages, batch 5', () => {
  it('PF-05 gives the same points as the Man Power terms, and sends no notes', () => {
    const terms = more.manPowerTerms.clauses.join(' ');
    for (const n of [10, 5]) expect(terms).toContain(`(${n})`);
    expect(how.earns.map((e) => e.points)).toEqual([10, 5, 5, 5]);
    expect(terms).toContain(`At most ${how.dailyCap} a day`);
    expect(JSON.stringify(load())).not.toMatch(/⟦|Δ|G45/);
  });

  it('MS-09 stays true: the server never returns when a message was read', () => {
    const src = fs.readFileSync('src/lib/server/dm.ts', 'utf8');
    expect(src.match(/SELECT[^`]*read_at AS/g)).toBeNull();
    expect(src).not.toMatch(/readAt/);
  });

  it('ST-06 names every unlock rule that can stop a man: today that is the number of posts', () => {
    expect([dm.unlock.minRooms, dm.unlock.minAccountDays], 'a stricter rule needs its own words on the page').toEqual([1, 0]);
  });

  it('no switch is drawn on the two pages that have nothing to switch, and ON-29 keeps no store of its own', () => {
    for (const r of ['messages/read-receipts', 'settings/messages-privacy']) expect(page(r)).not.toMatch(/Toggle|role="switch"|localStorage/);
    expect(page('welcome/customise')).not.toContain('localStorage');
  });
});
