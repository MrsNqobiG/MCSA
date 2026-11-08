import fs from 'node:fs';

/**
 * L90 — the crisis lines for tests, read from the one source (docs/extracted/crisis-lines.json and its label
 * override file). No test types a number: CLAUDE.md §2, "you never type a helpline number", and the
 * `no-typed-numbers` audit fails if one does.
 */
type Line = { name: string; what: string; number: string; href: string };
const read = <T>(rel: string): T => JSON.parse(fs.readFileSync(new URL(rel, import.meta.url), 'utf8')) as T;

type Override = { match: { href: string }; field?: string; value?: string; withdraw?: boolean };
const allOverrides = read<{ overrides: Override[] }>('../../docs/extracted/overrides/crisis-lines.override.json').overrides;
/** L132: rows withdrawn after a recorded failed check are not on the card, so no test expects them. */
const withdrawn = new Set(allOverrides.filter((o) => o.withdraw === true).map((o) => o.match.href));
const overrides = allOverrides.filter((o) => o.withdraw !== true);
export const LINES = read<Line[]>('../../docs/extracted/crisis-lines.json').filter((l) => !withdrawn.has(l.href));

/** Every tel: link on the card, in card order. */
export const TELS = LINES.filter((l) => l.href.startsWith('tel:')).map((l) => l.href);
/** The first line on the card: the one every "numbers are on screen" check looks for. */
export const FIRST_TEL = TELS[0];
/** The text (WhatsApp) line. */
export const TEXT_LINE = LINES.find((l) => l.href.startsWith('https://wa.me/'))!.href;
/** The line whose label the operator corrected (the Cipla helpline), identified through the override file. */
/** undefined if that row is withdrawn (L132): crisis-label.spec.ts then skips, and nothing else depends on it */
export const RELABELLED = overrides.find((o) => o.field === 'name' && !withdrawn.has(o.match.href)) as Required<Override> | undefined;
export const RELABELLED_LINE = RELABELLED ? LINES.find((l) => l.href === RELABELLED.match.href) : undefined;
/** CSS selector for "the numbers are on screen". */
export const NUMBERS = `a[href="${FIRST_TEL}"]`;
