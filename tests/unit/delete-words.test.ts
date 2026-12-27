import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Goodbye from '../../src/routes/goodbye/+page.svelte';
import Leave from '../../src/lib/LeavePanel.svelte';
import Care from '../../src/routes/expert/care/[id]/Body.svelte';
import Ticket from '../../src/routes/expert/ticket/[id]/Body.svelte';

/** Operator, 30 Nov and 8 Dec: the words change with the purge. An open help request no longer holds a deletion back, and stays without his name. */
describe('what he is told about deleting', () => {
  const nothing = () => {};
  const leave = render(Leave, { props: { now: 'confirm', busy: false, press: nothing, again: nothing, close: nothing } }).body;
  const bye = (ticket: string | null) => render(Goodbye, { props: { data: { ticket, gave: [0, 0, 0, 0, 0], days: 30 } } as never }).body;
  it.each([['after deleting', () => bye('t')], ['opened later', () => bye(null)]])('goodbye, %s: never "or later", and what happens to an open request', (_n, body) => {
    expect(body()).not.toMatch(/or later if/);
    expect(body()).toContain('without your name');
    expect(body()).toContain('30 days after you asked');
  });
  it('before he deletes: his open request stays without his name, nobody can answer it, and the numbers work', () => {
    expect(leave).toContain('without your name');
    expect(leave).toMatch(/nobody can answer you/i);
    expect(leave).toContain('The help numbers work now');
    expect(leave).not.toMatch(/everything/i);
  });
  it('no page says a deletion waits for a help request', () => {
    for (const f of ['src/routes/goodbye/+page.svelte', 'src/lib/LeavePanel.svelte', 'src/lib/screens/PrivacyScreen.svelte', 'config/retention.v0.json']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/or later if a help request|openCrisisTicket/);
  });
  it('the professional sees that he deleted his account, and no box to write in', () => {
    const data = { id: 'x', suggest: null, quiet: null, gentle: '', ref: 'r', saidYes: false, deleted: true };
    const care = render(Care, { props: { data, form: { mine: true, why: 'synthetic', messages: [] } } as never }).body;
    expect(care).toContain('He deleted his account');
    expect(care).not.toMatch(/\?\/reply|\?\/gentle|you may write first/);
    expect(care).toContain('?/read');
    const t = { id: 'x', tier: 1, since: new Date(), claimedAt: new Date(), renewBy: null, contact: false, route: 'deleted', heEnded: false, written: true, offered: null, handedNote: null };
    const ticket = render(Ticket, { props: { data: { t, now: Date.now() }, form: null } as never }).body;
    expect(ticket).toContain('He deleted his account');
    expect(ticket).toContain('/expert/care/x');
  });
});
