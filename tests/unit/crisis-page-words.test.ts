import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Care from '../../src/routes/expert/care/[id]/Body.svelte';
import End from '../../src/routes/expert/ticket/[id]/end/Body.svelte';
import His from '../../src/routes/care/Body.svelte';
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
  it('giving him back: the professional reads what the man\'s page will say, and that page is true for one who had somebody before', () => {
    const { body } = render(End, { props: { data: { id: 'x', offered: null, others: [], closeOn: false, outcomes: [], maxLetters: 9 }, form: null } as never });
    expect(body).toContain('He gets no message, but his page will say that no professional has his request.'); expect(body).not.toContain('He is not told.');
    const his = render(His, { props: { data: { signedIn: true, down: false, thread: { id: 'x', at: new Date().toISOString(), closed: false, saidYes: false, held: 'no' }, asking: false, doorOpen: false, messages: [], others: [], ref: 'r' }, form: null } as never }).body;
    expect(his).toContain('No professional has your request right now.'); expect(his).not.toContain('request yet');
  });
});
