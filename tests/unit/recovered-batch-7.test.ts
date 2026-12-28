import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { nextSession } from '../../src/lib/bookings-flow.js';

const PAGES = ['sessions', 'session', 'share-details', 'refer'];
const page = (r: string) => fs.readFileSync(`src/routes/bookings/${r}/+page.svelte`, 'utf8').replace(/<!--[\s\S]*?-->/g, '');

describe('G51: recovered pages, batch 7', () => {
  it('nothing is kept, sent or asked for on a page with no server behind it', () => {
    for (const r of PAGES) expect(page(r), r).not.toMatch(/localStorage|sessionStorage|indexedDB|method:\s*['"]POST|<form|<input|<textarea|<Field|navigator\.share|clipboard/);
  });

  it('none claims a code, a waitlist place, a shared detail or a sent card', () => {
    for (const r of PAGES) expect(page(r), r).not.toMatch(/code accepted|code applied|you are on the waitlist|details shared|receipt recorded|card (sent|copied)|join session/i);
  });

  it('the day a session code, waitlist, referral or call endpoint appears, these pages must be connected', () => {
    const api = fs.readdirSync('src/routes/api', { recursive: true }).map(String);
    expect(api.length).toBeGreaterThan(20);
    expect(api.filter((f) => /sponsor|waitlist|refer(ral)?\b|share-details|video|call-room/i.test(f))).toEqual([]);
  });

  it('a professional is given what N28 lists and nothing more', () => {
    const src = fs.readFileSync('src/lib/server/bookings.ts', 'utf8');
    expect(src).toMatch(/export async function expertBookings\b[\s\S]{0,200}expertBookingsWithMembers/); // the same rows, less the account id
    const sql = src.match(/export async function expertBookingsWithMembers[\s\S]*?SELECT ([\s\S]*?)\n\s+FROM/)?.[1] ?? '';
    expect(sql.split(',').map((c) => c.trim().split(' ')[0])).toEqual(['b.id', 'a.handle', 'b.member_account_id::text', 'b.mode', 'b.day', 'b.time', 'b.starts_at', 'b.status', 'b.created_at', 'b.offer_at']); // offer_at: the other time the professional offered (L1138), nothing of his
  });

  it('three waiting requests is still the server limit HP-24 states', () => {
    expect(fs.readFileSync('src/lib/server/bookings.ts', 'utf8')).toMatch(/if \(open >= 3\) \{ await client\.query\('ROLLBACK'\); return \{ ok: false, reason: 'too_many_open' \}/);
  });

  it('the next session is the soonest confirmed one, and one that began within the hour still counts', () => {
    const now = Date.parse('2026-12-24T10:00:00Z');
    const b = (id: string, status: 'requested' | 'confirmed' | 'declined' | 'cancelled', startsAt: string | null) => ({ id, status, startsAt, expertHandle: 'Pro_demo', mode: 'Call', day: 'Thu', time: '12:00' });
    const rows = [b('late', 'confirmed', '2026-12-26T10:00:00Z'), b('asked', 'requested', '2026-12-24T11:00:00Z'), b('past', 'confirmed', '2026-12-24T08:59:00Z'), b('no-time', 'confirmed', null)];
    expect(nextSession(rows, now)?.id).toBe('late');
    expect(nextSession([...rows, b('now', 'confirmed', '2026-12-24T09:30:00Z')], now)?.id).toBe('now');
    expect(nextSession([], now)).toBeNull();
  });
});
