/**
 * palette.mjs — the ONE place the palette is read from: docs/extracted/tokens.json (extracted from
 * the mock-up, never hand-edited) with docs/extracted/overrides/tokens.override.json applied
 * (operator decisions, with provenance). Used by gen-tokens, gen-crisis-card, convert-mockup and the
 * token-diff audit, so every consumer sees the same values and the same list of superseded hexes.
 * An override whose `from` does not match the extracted value is drift → hard failure.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const HEX = /^#[0-9A-Fa-f]{6}$/;

export function loadPalette() {
  const tokens = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'tokens.json'), 'utf8'));
  const ovPath = path.join(ROOT, 'docs', 'extracted', 'overrides', 'tokens.override.json');
  const ov = fs.existsSync(ovPath) ? JSON.parse(fs.readFileSync(ovPath, 'utf8')) : { palette: {} };
  const palette = { ...tokens.palette };
  const superseded = []; // [{ token, from, to }]
  for (const [token, o] of Object.entries(ov.palette ?? {})) {
    if (!(token in palette)) throw new Error(`tokens.override: "${token}" is not a palette token`);
    if (!HEX.test(o.from ?? '') || !HEX.test(o.to ?? '')) throw new Error(`tokens.override: ${token} needs 6-digit hex from/to`);
    if (o.from.toLowerCase() !== palette[token].toLowerCase()) throw new Error(`tokens.override: ${token}.from ${o.from} ≠ extracted ${palette[token]} — the mock-up changed; re-derive the override`);
    if (!ov.decidedBy || !ov.decidedOn) throw new Error('tokens.override: decidedBy/decidedOn required');
    palette[token] = o.to.toUpperCase();
    superseded.push({ token, from: o.from.toUpperCase(), to: o.to.toUpperCase() });
  }
  // The design defines two mood colours BY VALUE as palette tokens (low = LINE, okay = TINT).
  // A mood whose colour is an overridden token follows the override, so the app's logic (where
  // the converter substitutes the same hex) and the tokens module agree. Mood colours are not
  // otherwise changed here — their meaning is a separate OPEN item (CLAUDE.md Appendix #3).
  const moods = tokens.moods.map((m) => { const o = superseded.find((s) => s.from === m.color.toUpperCase()); return o ? { ...m, color: o.to, followsToken: o.token } : m; });
  return { palette, moods, superseded, provenance: superseded.length ? `${superseded.map((s) => s.token).join(', ')} darkened for AA contrast per docs/extracted/overrides/tokens.override.json — ${ov.decidedBy} (${ov.decidedOn})` : null };
}
