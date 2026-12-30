// F64: a screen or panel that is fetched only when opened carries its styles inside its own script. As a separate style file,
// SvelteKit links it in the head of the page that can open it, and every such file holds up the first paint (31 on Home: 0.9 s on slow 4G).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const INJECTED = '<svelte:options css="injected" />';
const phone = fs.readFileSync('src/lib/mockup/Phone.svelte', 'utf8');
const later = [...phone.matchAll(/<LaterScreen load=\{\(\) => import\('\.\.\/screens\/([A-Za-z]+\.svelte)'\)\}/g)].map((m) => `src/lib/screens/${m[1]}`);
const panels = ['src/lib/ReportPanel.svelte', 'src/lib/LeavePanel.svelte', 'src/lib/LogOutPanel.svelte', 'src/lib/AppNotice.svelte', 'src/lib/JoinSteps.svelte', 'src/lib/TourStrip.svelte', 'src/lib/look/ReadAloud.svelte'];

describe('styles of what loads later', () => {
  it('finds the screens the phone loads later', () => { expect(later.length).toBeGreaterThanOrEqual(20); });
  it.each([...later, ...panels])('%s carries its own styles', (file) => {
    expect(fs.readFileSync(file, 'utf8').startsWith(INJECTED)).toBe(true);
  });
});
