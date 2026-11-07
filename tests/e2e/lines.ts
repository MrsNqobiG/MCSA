import fs from 'node:fs';

/**
 * L90 — the crisis lines for tests, read from the one source (docs/extracted/crisis-lines.json and its label
 * override file). No test types a number: CLAUDE.md §2, "you never type a helpline number", and the
 * `no-typed-numbers` audit fails if one does.
 */
type Line = { name: string; what: string; number: string; href: string };
const read = <T>(rel: string): T => JSON.parse(fs.readFileSync(new URL(rel, import.meta.url), 'utf8')) as T;

export const LINES = read<Line[]>('../../docs/extracted/crisis-lines.json');
const overrides = read<{ overrides: { match: { href: string }; field: string; value: string }[] }>('../../docs/extracted/overrides/crisis-lines.override.json').overrides;

/** Every tel: link on the card, in card order. */
export const TELS = LINES.filter((l) => l.href.startsWith('tel:')).map((l) => l.href);
/** The first line on the card: the one every "numbers are on screen" check looks for. */
export const FIRST_TEL = TELS[0];
/** The text (WhatsApp) line. */
export const TEXT_LINE = LINES.find((l) => l.href.startsWith('https://wa.me/'))!.href;
/** The line whose label the operator corrected (the Cipla helpline), identified through the override file. */
export const RELABELLED = overrides.find((o) => o.field === 'name')!;
export const RELABELLED_LINE = LINES.find((l) => l.href === RELABELLED.match.href)!;
/** CSS selector for "the numbers are on screen". */
export const NUMBERS = `a[href="${FIRST_TEL}"]`;
