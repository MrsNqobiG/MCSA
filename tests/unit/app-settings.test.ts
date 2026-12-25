import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import cfg from '../../config/man-power.v0.json';
import retention from '../../config/retention.v0.json';
import breaks from '../../config/expert-breaks.v0.json';
import { appSettings } from '../../src/lib/server/app-settings';

/** F213 (AD-13, AD-14) — the two pages say what the code does. */
const code = (dir: string): string => fs.readdirSync(dir, { withFileTypes: true }).map((e) => e.isDirectory() ? code(path.join(dir, e.name)) : e.name.endsWith('.ts') ? fs.readFileSync(path.join(dir, e.name), 'utf8') : '').join('\n');

describe('the numbers the app runs on', () => {
  it('an open number has no value, and a used one has', () => {
    const all = appSettings(); expect(new Set(all.map((s) => s.name)).size).toBe(all.length);
    for (const s of all) { if (s.state === 'open') expect(s.value, s.name).toBeNull(); else expect(s.value, s.name).toMatch(/\d/); }
    expect(all.find((s) => s.name === 'Time to undo deleting an account')?.value).toBe(`${retention.deletionGraceDays} days`);
    const offered = breaks.offerAfter as { hoursOnCall: number | null; reviewedToday: number | null };
    expect(all.find((s) => s.name.startsWith('When a professional'))?.state).toBe(offered.hoursOnCall === null && offered.reviewedToday === null ? 'open' : 'standIn');
  });
  it('Man Power: the page says a real-life action earns nothing yet, and the others do; the code agrees', () => {
    const all = code('src/lib/server') + code('src/routes');
    for (const k of cfg.kinds) expect(new RegExp(`earn\\([^)]*'${k.id}'`).test(all), k.id).toBe(k.id !== 'action');
  });
});
