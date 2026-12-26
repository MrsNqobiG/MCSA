import { expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';

/** F264 — /help must open as its own page, from the phone, with no signal: a link inside the app's own pages asks the network first. */
it('every link to the help page opens it as a page of its own', () => {
  const bare = (readdirSync('src', { recursive: true }) as string[]).filter((f) => f.endsWith('.svelte')).flatMap((f) =>
    [...readFileSync(`src/${f}`, 'utf8').matchAll(/<a\b(?:[^>{]|\{[^}]*\})*\bhref=(?:"\/help["?#]|\{\s*['`"]\/help['`"?#])(?:[^>{]|\{[^}]*\})*>/g)].map((m) => m[0]).filter((a) => !a.includes('data-sveltekit-reload')).map((a) => `${f}: ${a}`));
  expect(bare).toEqual(['lib/MockupApp.svelte: <a class="nojs-help" href="/help">']); // only shown with no JavaScript, where every link is a page of its own
});
