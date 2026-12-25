import { describe, it, expect } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * L90 — the crisis card cannot change by accident (pre-mortem A2; plan guardrail G10). The v2 restyle rebuilds the
 * token pipeline the card generator reads (tools/palette.mjs), so this pin catches any knock-on change to the card's
 * bytes. The static fallback copy must stay byte-identical to the served card, and the card stays plain.
 */
const ROOT = path.resolve(__dirname, '..', '..');
const pin = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'crisis-card.pin.json'), 'utf8')) as { file: string; sha256: string };
const card = fs.readFileSync(path.join(ROOT, pin.file));
const sha = (b: Buffer) => crypto.createHash('sha256').update(b).digest('hex');

describe('crisis card pin', () => {
  it('the generated card matches its pinned hash (a change needs a reviewed pin update)', () => {
    expect(sha(card), `the card changed — review ${pin.file}, then update config/crisis-card.pin.json with a ledger entry`).toBe(pin.sha256);
  });
  it('the static fallback copy is byte-identical to the served card', () => {
    expect(sha(fs.readFileSync(path.join(ROOT, 'static', 'help-card.html')))).toBe(sha(card));
  });
  it('the card says in one line what it is, for search engines and shared links (L768)', () => {
    const lines = [...card.toString('utf8').matchAll(/<meta name="description" content="([^"]*)">/g)].map((m) => m[1]);
    expect(lines).toHaveLength(1);
    expect(lines[0].length).toBeGreaterThanOrEqual(50);
    expect(lines[0].length).toBeLessThanOrEqual(160);
    expect(lines[0]).not.toMatch(/\d{3}|⟦/); // a number belongs in the list, where its check date is shown
  });
  it('the card is plain: no script, no web font, no outside stylesheet or image, under 50 KB', () => {
    const html = card.toString('utf8');
    expect(card.byteLength).toBeLessThanOrEqual(50 * 1024);
    expect(html).not.toMatch(/<script\b|@font-face|<link\b[^>]*stylesheet|<img\b|url\(/i);
  });
});
