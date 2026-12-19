// CI-F8/F9 (corrector A, 19 Dec 2026): the runtime half of the log rule. A whitelisted field name does not let prose
// through, and a msg that is not an event name is never written. Synthetic strings only.
import { describe, expect, it } from 'vitest';
import { eventName, sanitise } from '../../src/lib/server/log';

describe('log.ts sanitise — values, not only names', () => {
  it('keeps numbers, booleans and short slugs', () => {
    expect(sanitise({ count: 3, status: 200, kind: 'api_500', route: '/api/crisis/tickets', ticketId: '0f0e-aa' }))
      .toEqual({ count: 3, status: 200, kind: 'api_500', route: '/api/crisis/tickets', ticketId: '0f0e-aa' });
  });
  it('redacts prose in a whitelisted field', () => {
    expect(sanitise({ reason: 'synthetic words he wrote, with spaces' })).toEqual({ reason: '_redacted' });
  });
  it('redacts objects and long strings in a whitelisted field', () => {
    expect(sanitise({ name: { body: 'x' }, kind: 'a'.repeat(81) })).toEqual({ name: '_redacted', kind: '_redacted' });
  });
  it('drops a non-whitelisted field by value', () => {
    expect(sanitise({ body: 'x' })).toEqual({ _dropped_body: true });
  });
});

describe('log.ts eventName', () => {
  it('keeps a snake_case event name', () => expect(eventName('tier1_broadcast')).toBe('tier1_broadcast'));
  it('replaces a built message', () => expect(eventName('post saved: synthetic words')).toBe('unnamed_event'));
});
