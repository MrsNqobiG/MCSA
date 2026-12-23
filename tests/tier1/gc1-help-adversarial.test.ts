// Tester (gemini/crisis-tests, 19 Dec 2026): adversarial Tier-1 cases for GC1 — the Gemini-derived help numbers
// (src/lib/help-lines.js, PlainNumbersBlock, /help/numbers, /help/someone-else, the error page). Each case names the
// way the builder's own tests (tests/tier1/help-numbers.test.ts) could pass while a man loses a number.
// No helpline number is typed here: every value is read from docs/extracted/crisis-lines.json or the generated module.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import * as fc from 'fast-check';
import { crisisLines, labelOverrides } from '../../src/lib/generated/crisis-lines';
import {
  groupCrisisLines,
  checkNoteForLine,
  isEmergencyLine,
  isTextLine,
  isGbvLine,
  HELP_SAFETY,
  type CrisisLineItem
} from '../../src/lib/help-lines.js';

const LINES = crisisLines as readonly CrisisLineItem[];
const SOURCE = JSON.parse(fs.readFileSync('docs/extracted/crisis-lines.json', 'utf8')) as { name: string; href: string }[];

describe('GC1 adversarial: the grouping (help-lines.js)', () => {
  it('is a partition for ANY order or subset of the card lines: nothing lost, nothing doubled, GBV only from Talk', () => {
    fc.assert(
      fc.property(fc.shuffledSubarray([...LINES]), (subset) => {
        const g = groupCrisisLines(subset);
        const shown = [...g.talk, ...g.text, ...g.danger];
        expect(shown.length).toBe(subset.length);
        expect(new Set(shown.map((l) => l.href)).size).toBe(subset.length);
        for (const l of subset) expect(shown).toContain(l);
        for (const l of g.gbv) expect(g.talk).toContain(l);
        // the order inside each group is the card's order (a man reads them in the card's order)
        for (const k of ['talk', 'text', 'danger'] as const) {
          const idx = g[k].map((l) => subset.indexOf(l));
          expect(idx).toEqual([...idx].sort((a, b) => a - b));
        }
      })
    );
  });

  it('each group holds EXACTLY its lines — no group is allowed to come back empty (the builder\'s loops over g.text / g.gbv pass when a group is empty)', () => {
    // mutation run (19 Dec): `if (isGbvLine(line)) g.gbv.push(line)` → never, and `else if (isTextLine(line))` → never,
    // both survived tests/tier1/help-numbers.test.ts: N22 would lose its GBV block and HP-01 its WhatsApp group.
    const g = groupCrisisLines(LINES);
    expect(g.gbv).toEqual(LINES.filter(isGbvLine));
    expect(g.text).toEqual(LINES.filter((l) => !isEmergencyLine(l) && isTextLine(l)));
    expect(g.danger).toEqual(LINES.filter(isEmergencyLine));
    expect(g.talk).toEqual(LINES.filter((l) => !isEmergencyLine(l) && !isTextLine(l)));
    expect(g.gbv.length, 'the card has the operator-approved GBV row').toBeGreaterThan(0);
    expect(g.text.length, 'the card has a WhatsApp line').toBeGreaterThan(0);
    expect(g.talk.length).toBeGreaterThan(0);
  });

  it('a wa.me address only counts when it IS the link, not when it appears inside another link', () => {
    const tel = LINES.find((l) => l.href.startsWith('tel:') && !isEmergencyLine(l))!;
    expect(isTextLine({ ...tel, name: 'X', href: 'tel:0?https://wa.me/' })).toBe(false);
  });

  it('throws on every malformed shape, never returns a list with a hole in it', () => {
    const good = LINES[0];
    const bad = [
      null,
      undefined,
      { ...good, number: '' },
      { ...good, href: '' },
      { ...good, number: undefined },
      { ...good, href: undefined }
    ] as unknown as CrisisLineItem[];
    for (const b of bad) {
      expect(() => groupCrisisLines([...LINES, b]), JSON.stringify(b)).toThrow();
      expect(() => groupCrisisLines([b, ...LINES]), JSON.stringify(b)).toThrow();
    }
  });

  it('a WhatsApp line is "Text" by its wa.me link even if its label loses the word WhatsApp, and vice versa', () => {
    const wa = LINES.find((l) => l.href.startsWith('https://wa.me/'));
    expect(wa, 'the card has a WhatsApp line').toBeTruthy();
    expect(isTextLine({ ...wa!, name: 'SADAG text line' })).toBe(true);
    const tel = LINES.find((l) => l.href.startsWith('tel:') && !isEmergencyLine(l) && !isGbvLine(l))!;
    expect(isTextLine({ ...tel, name: tel.name + ' (WhatsApp too)' })).toBe(true); // label alone also counts — documented
    expect(isTextLine(tel)).toBe(false);
  });

  it('the emergency test is a whole word: "Policeman Helpline" or "AmbulanceCo" style labels do not count as emergency', () => {
    const base = LINES.find((l) => !isEmergencyLine(l))!;
    expect(isEmergencyLine({ ...base, name: 'Policeman support' })).toBe(false);
    expect(isEmergencyLine({ ...base, name: 'AmbulanceCo' })).toBe(false);
    expect(isEmergencyLine({ ...base, name: 'Police' })).toBe(true);
    expect(isGbvLine({ ...base, name: 'GBVX' })).toBe(false);
  });

  it('a label override can never move Police or Ambulance out of "Someone is in danger" (N22 shows only that group)', () => {
    // the override file may change labels (never numbers, CLAUDE.md §2). The danger group is chosen BY LABEL, so an
    // override that renamed "Police" would silently empty N22's emergency block. Every source line that is an
    // emergency line by its source label must still be one after the overrides.
    const srcEmergency = SOURCE.filter((s) => /\b(police|ambulance)\b/i.test(s.name));
    expect(srcEmergency.length, 'the source has police and ambulance rows').toBeGreaterThanOrEqual(2);
    for (const s of srcEmergency) {
      const shown = LINES.find((l) => l.href === s.href);
      expect(shown, `${s.href} is on the card`).toBeTruthy();
      expect(isEmergencyLine(shown!), `${s.href} label "${shown!.name}" still reads as emergency`).toBe(true);
    }
    for (const [href, o] of Object.entries(labelOverrides)) {
      const src = SOURCE.find((s) => s.href === href);
      if (src && /\b(police|ambulance)\b/i.test(src.name) && o.name) expect(o.name).toMatch(/\b(police|ambulance)\b/i);
    }
    expect(groupCrisisLines(LINES).danger.map((l) => l.href).sort()).toEqual(srcEmergency.map((s) => s.href).sort());
  });

  it('check notes: emergency lines get the emergency note, every other line the helpline note — none blank', () => {
    for (const l of LINES) {
      const n = checkNoteForLine(l);
      expect(n.trim().length).toBeGreaterThan(0);
      expect(n).toBe(isEmergencyLine(l) ? HELP_SAFETY.checkNotes.emergencyUnchecked : HELP_SAFETY.checkNotes.helplineUnchecked);
    }
    expect(HELP_SAFETY.checkNotes.emergencyUnchecked).not.toBe(HELP_SAFETY.checkNotes.helplineUnchecked);
  });
});

describe('GC1 adversarial: the error page cannot lose the numbers', () => {
  it('every card line has a unique href (PlainNumbersBlock keys its {#each} by href: a duplicate throws while rendering — on the error page that means SvelteKit\'s bare fallback, with no numbers)', () => {
    const hrefs = LINES.map((l) => l.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('the error page and the numbers block never call groupCrisisLines (it throws by design; on the error page a throw = no numbers)', () => {
    for (const f of ['src/routes/+error.svelte', 'src/lib/components/PlainNumbersBlock.svelte']) {
      const src = fs.readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/groupCrisisLines\s*\(/);
    }
  });

  it('the error page shows the full card list (no lines= filter) and imports it from the generated module only', () => {
    const src = fs.readFileSync('src/routes/+error.svelte', 'utf8');
    const use = src.match(/<PlainNumbersBlock[^>]*>/g) ?? [];
    expect(use.length, 'the numbers block is on the error page').toBe(1);
    expect(use[0], 'no subset passed in').not.toMatch(/\blines=/);
    const block = fs.readFileSync('src/lib/components/PlainNumbersBlock.svelte', 'utf8');
    expect(block).toMatch(/from '\$lib\/generated\/crisis-lines'/);
  });

  it('RED (finding F-03): the last-resort page src/error.html exists and carries every number — SvelteKit serves it when the ROOT layout itself fails, where +error.svelte cannot render', () => {
    // GC1 says "the numbers on every error page". +error.svelte renders inside the root +layout.svelte; when that layout
    // throws, SvelteKit falls back to src/error.html, and without one to its built-in "Internal Error" text — no numbers.
    // The service worker hides this for a phone that already has it (a 5xx counts as no signal), never on a first visit.
    expect(fs.existsSync('src/error.html'), 'src/error.html is missing: the fallback error page has no numbers').toBe(true);
    const html = fs.readFileSync('src/error.html', 'utf8');
    for (const l of LINES) expect(html, l.href).toContain(`href="${l.href}"`);
  });

  it('the error page block is unconditional (no {#if} around it: a 4xx and a 5xx both show the numbers)', () => {
    const src = fs.readFileSync('src/routes/+error.svelte', 'utf8');
    const markup = src.replace(/<script[\s\S]*?<\/script>/, '').replace(/<style[\s\S]*?<\/style>/, '');
    const before = markup.slice(0, markup.indexOf('<PlainNumbersBlock'));
    const opens = (before.match(/\{#(if|each|await|key)\b/g) ?? []).length;
    const closes = (before.match(/\{\/(if|each|await|key)\}/g) ?? []).length;
    expect(opens - closes, 'the numbers block sits inside no open block').toBe(0);
  });
});

describe('GC1 adversarial: nothing rejected came back in', () => {
  // review/crisis-triage.md rejects these Gemini files. A later merge must not bring any of them back silently.
  const REJECTED = [
    'src/routes/help/request/+page.svelte',
    'src/routes/help/status/+page.svelte',
    'src/routes/help/saved-offline/+page.svelte',
    'src/routes/help/no-counsellor/+page.svelte',
    'src/routes/help/text/+page.svelte',
    'src/routes/help/callback/+page.svelte',
    'src/routes/help/location/+page.svelte',
    'src/routes/help/care/+page.svelte',
    'src/routes/help/check-in-notice/+page.svelte',
    'src/routes/help/heavy-checkin/+page.svelte',
    'src/routes/help/home-safety/+page.svelte',
    'src/routes/help/post-waiting/+page.svelte',
    'src/lib/help-care.js',
    'src/lib/server/six-store-guard.ts',
    'src/lib/server/audit-chain.ts',
    'src/lib/server/member-core-store.ts',
    'src/lib/server/clinical-store.ts',
    'src/lib/server/rate-limit.ts',
    'src/lib/server/member-session.ts',
    'src/lib/server/hooks-pipeline.ts',
    'src/lib/server/pg-pools.ts',
    'src/routes/api/admin/helplines/+server.ts',
    'db/migrations/001_six_store_boundaries.sql'
  ];
  it('no rejected Gemini file exists on this branch', () => {
    for (const f of REJECTED) expect(fs.existsSync(f), f).toBe(false);
  });

  it('no migration creates a schema outside the four stores + one (+ monitor), and none creates research/custodian/auth', () => {
    const allowed = new Set(['operational', 'clinical', 'analytics', 'audit', 'channel', 'monitor', 'public']);
    for (const f of fs.readdirSync('db/migrations')) {
      const sql = fs.readFileSync(`db/migrations/${f}`, 'utf8');
      for (const m of sql.matchAll(/CREATE\s+SCHEMA\s+(?:IF\s+NOT\s+EXISTS\s+)?"?([a-z_]+)"?/gi)) expect(allowed.has(m[1].toLowerCase()), `${f}: schema ${m[1]}`).toBe(true);
      expect(sql, f).not.toMatch(/\b(research|custodian)\./i);
      expect(sql, f).not.toMatch(/\bauth\.(sessions|step_up_tokens)\b/i);
    }
  });

  it('/api/checkin still goes through the consent-gated storeCheckin (Gemini batch 23 dropped the gate)', () => {
    const src = fs.readFileSync('src/routes/api/checkin/+server.ts', 'utf8');
    expect(src).toMatch(/storeCheckin/);
    expect(src).not.toMatch(/member-core-store|six-store-guard/);
  });
});
