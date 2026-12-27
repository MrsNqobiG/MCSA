import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

/** L951, M21: what a staff phone shows. The three kinds of alert stand apart: a word about a stuck phone, or a new message, never takes the
 *  place of "someone is waiting for a person". The worker's own code is run here, with a stand-in for the browser. */
const src = readFileSync('src/service-worker.ts', 'utf8');
const part = src.slice(src.indexOf("self.addEventListener('push'"), src.indexOf("self.addEventListener('notificationclick'"));
async function shown(sent: unknown) {
  const on: Record<string, (e: unknown) => void> = {}, show = vi.fn(async (_title: string, _o: { body: string; tag: string }) => {}), receipt = vi.fn(async () => {});
  new Function('self', 'receipt', ts.transpile(part, { target: ts.ScriptTarget.ES2022 }))({ addEventListener: (n: string, f: (e: unknown) => void) => { on[n] = f; }, registration: { showNotification: show } }, receipt);
  let done: unknown; on.push({ data: { json: () => { if (sent instanceof Error) throw sent; return sent; } }, waitUntil: (p: unknown) => { done = p; } }); await done;
  expect(show).toHaveBeenCalledTimes(1);
  return { title: show.mock.calls[0][0], ...show.mock.calls[0][1], receipts: receipt.mock.calls };
}
describe('an alert on a staff phone', () => {
  it('each kind has its own place', async () => {
    const tags = [];
    for (const k of [undefined, 'reply', 'watch']) tags.push((await shown({ t: 'T', b: 'SYNTH', ...(k ? { k } : {}) })).tag);
    expect(tags).toEqual(['mcsa-staff-alert', 'mcsa-staff-reply', 'mcsa-staff-watch']);
  });
  it('a kind it does not know, or one it cannot read, is still shown, as the most serious', async () => {
    expect((await shown({ b: 'SYNTH', k: 'x"y' })).tag).toBe('mcsa-staff-alert');
    expect(await shown(new Error('unreadable'))).toMatchObject({ title: 'MCSA', body: 'You have something waiting in MCSA.', tag: 'mcsa-staff-alert' });
  });
  it('it says what we sent and tells us that it was shown', async () => {
    expect(await shown({ t: 'T', b: 'SYNTH line' })).toMatchObject({ body: 'SYNTH line', receipts: [['T', 'shown']] });
  });
});
