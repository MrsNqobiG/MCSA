import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { crisisLines, labelOverrides, extraCrisisLines } from '../../src/lib/generated/crisis-lines';
import { mergeCrisisLines } from '../../src/lib/crisis-merge.js';
import { Component } from '../../src/lib/mockup/logic.js';

/**
 * L304 (operator, 9–10 Nov: "Approve, no hours"): the help card says what each organisation does, in the words drafted
 * from each organisation's own pages (POST_DEMO_BUILD_PROMPT workstream 1 item 8), with no hours or cost claim until a
 * person confirms them by phone (§12.4). Changed only through the override file (`what`), never a number or a link.
 * Rows are found by NAME here: this test types no number.
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const card = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'generated', 'crisis-card.html'), 'utf8');
const extracted = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'crisis-lines.json'), 'utf8')) as { name: string; number: string; href: string }[];

const APPROVED: Record<string, string> = {
  'SADAG Suicide Crisis Line': 'Talk to a trained counsellor. SADAG is a mental health NGO.',
  'Cipla Mental Health Helpline (via SADAG)': 'Talk. Mental health support. A helpline listed by SADAG.',
  'SADAG WhatsApp': 'Text instead of calling. From SADAG, a mental health NGO.',
  'LifeLine': 'Talk to a trained professional: trauma, suicide, relationships and more.',
  'GBV Command Centre': 'Violence or abuse at home. Social workers answer and can connect you to the police.'
};
// hours, cost and availability, in the ways they are usually said (review, 10 Nov)
const HOURS = /\b24\b|24\/7|\b24h\b|hour|any ?time|always|round the clock|day or night|7 days|weekday|free|no charge|costs? nothing|\bR ?0\b|toll|\d ?(am|pm)\b|open\b/i;

/** The card's row for a name: its "what" text (the pending note stripped) and its number. */
function rowOf(name: string) {
  const at = card.indexOf(`<span class="name">${name}</span>`);
  expect(at, `the card has a row named "${name}"`).toBeGreaterThan(-1);
  const chunk = card.slice(at, card.indexOf('</a>', at));
  const what = (chunk.match(/<span class="what">([\s\S]*?)<\/span>/)?.[1] ?? '').replace(/\s*<em class="pending">[\s\S]*?<\/em>/, '').trim();
  const num = chunk.match(/<span class="num">([^<]*)<\/span>/)?.[1] ?? '';
  return { what, num };
}

describe('the help card says what each organisation does (L304)', () => {
  for (const [name, words] of Object.entries(APPROVED)) {
    it(`${name}: the approved words, with no hours or cost claim`, () => {
      const { what } = rowOf(name);
      expect(what).toBe(words);
      expect(what).not.toMatch(HOURS);
    });
  }

  it('Police and Ambulance keep their lines', () => {
    for (const name of ['Police', 'Ambulance']) expect(rowOf(name).what.length).toBeGreaterThan(0);
  });

  it('no number changed: every extracted row shows its own number', () => {
    for (const l of extracted) {
      const shown = crisisLines.find((c) => c.href === l.href);
      expect(shown?.number, l.href).toBe(l.number);
    }
  });

  it('the app\'s own help screen (A8) gets the same words: the design\'s lines through the same merge wire.js uses', () => {
    const design = (new Component({ startScreen: 'help' }).renderVals() as unknown as { lines: { href: string; name: string; what: string; age: number }[] }).lines;
    const a8 = mergeCrisisLines(design, { labelOverrides, extraCrisisLines, withdrawnLines: [] }) as { name: string; what: string }[];
    for (const [name, words] of Object.entries(APPROVED)) {
      const l = a8.find((c) => c.name === name);
      expect(l, `A8 has a row named "${name}"`).toBeTruthy();
      expect(l!.what.replace(/\s*Not yet checked by phone\.$/, ''), name).toBe(words);
      expect(l!.what).not.toMatch(HOURS);
    }
  });

  it('every phone row on the card shows the number of its own row in the generated list', () => {
    for (const l of crisisLines) if (l.href.startsWith('tel:')) expect(rowOf(l.name).num, l.name).toBe(l.number);
  });

  it('every "what" line in the override file: one per row, sourced, dated, never marked checked by a person, no hours', () => {
    const o = (JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'overrides', 'crisis-lines.override.json'), 'utf8')).overrides as { match: { href: string }; field: string; value: string; source: string; verifiedOn: string; verifiedBy: string }[]).filter((x) => x.field === 'what');
    expect(new Set(o.map((x) => x.match.href)).size, 'one "what" per row').toBe(o.length);
    for (const e of o) {
      expect(e.value, e.match.href).not.toMatch(HOURS);
      expect(e.source).toMatch(/https?:\/\//);
      expect(e.verifiedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(e.verifiedBy).toBe('pending');
    }
    for (const [name, words] of Object.entries(APPROVED)) {
      const row = crisisLines.find((c) => c.name === name)!;
      expect(o.find((x) => x.match.href === row.href)?.value, name).toBe(words);
    }
  });
});
