// A13 Majita map panel (Gemini batch 00, reviewed 19 Dec 2026): look and safety guards on the source, and a server render
// that shows it lists every province, hides small rows in words, carries no pins and links to /help.
// (Gemini's version also covered GrootmanWorryCard and EscalationPanel: Crisis-team files, not in this branch.)
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { render } from 'svelte/server';
import BrotherhoodMapPanel from '../../src/lib/components/BrotherhoodMapPanel.svelte';
import { aggregateBrotherhoodMap, MAP_CONFIG, SA_PROVINCES } from '../../src/lib/brotherhood-map.js';

const FILE = 'src/lib/components/BrotherhoodMapPanel.svelte';

describe('A13 BrotherhoodMapPanel', () => {
  it('uses no raw HTML, hex colours, blur, typed numbers or unscaled font sizes, and 48px+ targets', () => {
    const src = fs.readFileSync(FILE, 'utf8');
    expect(src).not.toContain('{@html');
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(src).not.toMatch(/backdrop-filter|blur\(|gradient/);
    expect(src).not.toMatch(/tel:|wa\.me|\d{7,}/);
    const style = src.slice(src.indexOf('<style>'), src.indexOf('</style>'));
    for (const m of style.matchAll(/font(?:-size)?\s*:\s*([^;}]*)/g)) {
      if (/\d+(\.\d+)?px/.test(m[1])) expect(m[1], m[0]).toMatch(/calc\([^)]*px \* var\(--(lk-a|access-text)/);
    }
    for (const m of style.matchAll(/min-height:\s*(\d+)px/g)) expect(Number(m[1]), m[0]).toBeGreaterThanOrEqual(48);
  });

  it('renders every province, says in words when a row is hidden, has no pins, and links to /help', () => {
    const summary = aggregateBrotherhoodMap(Array.from({ length: 23 }, () => ({ province: 'Gauteng', optedIn: true })));
    const { body } = render(BrotherhoodMapPanel, { props: { summary, demoMode: true } });
    for (const p of SA_PROVINCES) expect(body).toContain(p);
    expect(body).toContain('About 25 men');
    expect(body).toContain(MAP_CONFIG.copy.suppressedLabel);
    expect(body).toContain('DEMO DATA');
    expect(body).toContain('data-no-pins="true"');
    expect(body).toMatch(/href="\/help"/);
  });
});
