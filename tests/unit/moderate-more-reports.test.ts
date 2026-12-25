import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import Page from '../../src/routes/moderate/+page.svelte';

/** L791: the page shows the oldest 50 reports; when more are waiting it must say so. */
const item = (i: number) => ({ id: `r${i}`, createdAt: '2026-12-25T10:00:00.000Z', kind: 'member', ref: `man_${i}`, roomId: null, reason: null, isDemo: false, target: null });
const words = (shown: number, open: number) => render(Page as never, { props: { form: null, data: {
  needsWhy: false, why: 'x', ai: false, suggestions: {}, crews: [], moves: [], crewsAlone: [], crewPlaces: [], waits: [], names: [], rallies: [], words: [], requests: [], held: [], looks: { items: [], hidden: 0 },
  items: Array.from({ length: shown }, (_, i) => item(i)), reportsOpen: open } } } as never).body.replace(/<!--.*?-->/g, '').replace(/\s+/g, ' ');

describe('the moderator is told when the list is not all of it', () => {
  it('says how many there are when more are open than shown', () => { expect(words(50, 73)).toContain('Showing the oldest 50 of 73 open reports. Decide some of these to see the rest.'); });
  it('says nothing of the kind when he sees them all, or none', () => { for (const n of [0, 3]) expect(words(n, n)).not.toContain('Showing the oldest'); });
});
