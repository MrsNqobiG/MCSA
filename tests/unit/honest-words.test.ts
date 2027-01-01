import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { crisisLines, crisisCheckedDate, labelOverrides, extraCrisisLines, withdrawnLines } from '../../src/lib/generated/crisis-lines';
import { mergeCrisisLines } from '../../src/lib/crisis-merge.js';
import { Component } from '../../src/lib/mockup/logic.js';
import extracted from '../../docs/extracted/crisis-lines.json';

/** L1426 (operator, 1 Jan 2027): nothing on file shows that anybody rang the numbers, so no help page may say or draw that they were checked. */
const read = (f: string) => fs.readFileSync(f, 'utf8');
const note = (h: string) => h.match(/<p class="note">([\s\S]*?)<\/p>/)?.[1] ?? '';
const app = { crisisCheckedDate, labelOverrides, extraCrisisLines, withdrawnLines };

describe('a check that nobody has on file is not claimed', () => {
  it.each(['src/lib/generated/crisis-card.html', 'static/help-card.html', 'src/error.html'])('%s says "Not yet checked by phone" and draws every ring empty', (f) => {
    const html = read(f);
    expect(note(html)).toMatch(/^Not yet checked by phone\. This page works without an account/);
    expect(html).not.toMatch(/Numbers checked|2026|that check ages/);
    const full = [...html.matchAll(/stroke-dasharray="([\d.]+) 44"/g)].map((m) => Number(m[1]));
    expect(full).toHaveLength(crisisLines.length); expect(full.every((n) => n === 0)).toBe(true);
  });
  it('the help screen in the app says and draws the same', () => {
    expect(crisisCheckedDate).toBeNull();
    const rows = mergeCrisisLines(new Component().renderVals().lines, app) as { dash: string }[];
    expect(rows).toHaveLength(crisisLines.length); expect(rows.every((r) => r.dash.startsWith('0 '))).toBe(true);
    const words = JSON.parse(read('config/copy-overrides.v0.json')).overrides.helpCheckedLine.value as string;
    expect(words).toMatch(/^Not yet checked by phone\./); expect(words).not.toMatch(/2026|ring/);
    expect(read('src/lib/mockup/Phone.svelte')).not.toContain('Numbers checked');
  });
  it('once a check is on file the rings show its age again', () => {
    const rows = mergeCrisisLines(new Component().renderVals().lines, { ...app, crisisCheckedDate: 'a date' }) as { dash: string }[];
    expect(rows.some((r) => !r.dash.startsWith('0 '))).toBe(true);
  });
  it('the numbers themselves are the extracted ones, untouched', () => {
    for (const l of extracted as { href: string; number: string }[]) expect(crisisLines.find((c) => c.href === l.href)?.number).toBe(l.number);
  });
});
it('the privacy centre promises the copy it gives: what we hold, in one file', () => {
  const s = read('src/lib/screens/PrivacyScreen.svelte');
  expect(s).toContain('A copy of what we hold, in a plain file'); expect(s).not.toContain('A copy of everything');
});
