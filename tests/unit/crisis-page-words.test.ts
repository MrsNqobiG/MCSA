import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Care from '../../src/routes/expert/care/[id]/Body.svelte';
import FollowUps from '../../src/routes/expert/follow-ups/Body.svelte';

/** Review of the five crisis pieces, 26 Dec: words and forms that were not true for every case. Synthetic only. */
describe('the professional\'s pages', () => {
  const data = { id: 'x', suggest: null, quiet: null, gentle: '', ref: 'r', saidYes: false };
  const care = (form: object | null) => render(Care, { props: { data, form } as never }).body;
  it('after the gentle message there is no reply form without a reason: it would say "Sent" and "Give a reason first" together', () => {
    expect(care({ mine: true, done: 'Sent. The conversation stays open.' })).not.toContain('?/reply');
    expect(care({ mine: true, why: '' })).not.toContain('?/reply');
    expect(care({ mine: true, why: 'synthetic', messages: [] })).toContain('?/reply');
  });
  it('from last night: true for a request that came back, and for a man who said yes to a check-in', () => {
    const { body } = render(FollowUps, { props: { data: { items: [{ id: 'x', tier: null, since: new Date() }] }, form: null } as never });
    expect(body).not.toMatch(/nobody has taken|These men asked|, asked /);
    expect(body).toContain('nobody has them now');
  });
});
