import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** G85: five pages each had their own copy of the read-aloud code, which ignored the voice and speed he had picked. */
describe('G85: read-aloud goes through the one place that knows his voice and speed', () => {
  it('only that place, the settings page and the help numbers page (Crisis builder) touch the phone\'s voice', () => {
    const own = fs.globSync('src/**/*.{svelte,ts,js}').filter((f) => /SpeechSynthesisUtterance|speechSynthesis\s*\.\s*(speak|cancel)/.test(fs.readFileSync(f, 'utf8'))).sort();
    expect(own).toEqual(['src/lib/access-prefs.js', 'src/routes/help/numbers/+page.svelte']);
    const lines = fs.globSync('src/**/*.svelte').filter((f) => /\bspeak(Lines)?\(/.test(fs.readFileSync(f, 'utf8'))).sort();
    expect(lines, 'a page that reads its own way has no pause and no stop').toEqual(['src/lib/AccessSettings.svelte', 'src/lib/ReadAloud.svelte', 'src/routes/help/numbers/+page.svelte']);
  });
  it('a man\'s own words get only a voice that stays on the phone: his journal says so, and no page with other men\'s words has the control', () => {
    const uses = fs.globSync('src/routes/**/*.svelte').filter((f) => fs.readFileSync(f, 'utf8').includes('ReadAloud.svelte'));
    expect(uses.length).toBe(14);
    for (const f of uses) expect(f).not.toMatch(/messages|posts|majita|firesides|crews|care/);
    for (const f of uses.filter((x) => /journal/.test(x))) for (const [use] of fs.readFileSync(f, 'utf8').matchAll(/<ReadAloud[^>]*>/g)) expect(use, f).toMatch(/ his[ />]/);
    expect(uses.some((f) => f.includes('journal'))).toBe(true);
    expect(fs.readFileSync('src/lib/ReadAloud.svelte', 'utf8')).toContain('userContent: his');
  });
});
