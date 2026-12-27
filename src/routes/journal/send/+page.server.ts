import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { SHARE, mayAsk, myShare, sayNo, sendEntries } from '$lib/server/journal-share';
import { limited } from '$lib/server/ratelimit';

/** BM-33, BM-34 (F361): who asked, his answer, and what he sent. His journal is read on his phone only: this page gets what he presses Send on, and nothing else. */
const EMPTY = { asks: [], sent: [], stopped: false } as Awaited<ReturnType<typeof myShare>>;
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const base = { consent: SHARE.consent, most: SHARE.mostEntries, letters: SHARE.maxLetters };
  if (!locals.session) return { ...base, state: 'signed_out' as const, ...EMPTY };
  try { return { ...base, state: 'ok' as const, ...(await myShare(locals.session.accountId)) }; } catch { return { ...base, state: 'down' as const, ...EMPTY }; }
};
const Entry = z.object({ at: z.iso.datetime(), prompt: z.string().max(200).nullable(), text: z.string().trim().min(1).max(SHARE.maxLetters * 2) });
const Entries = z.array(Entry).min(1).max(SHARE.mostEntries), Id = z.uuid();
const OUT = 'You are signed out. Sign in, then try again. Nothing was sent.', GONE = 'That can\'t be done now: it was answered already, or they don\'t work with you now. Nothing was sent.', DOWN = 'MCSA didn\'t answer, so we can\'t say if that went through. Open this page again to see.';
const parsed = (s: unknown): unknown => { try { return JSON.parse(String(s ?? '')); } catch { return null; } };
export const actions: Actions = {
  send: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: OUT }); const f = await request.formData(), id = Id.safeParse(f.get('ask')), e = Entries.safeParse(parsed(f.get('entries')));
    if (!id.success || !e.success) return fail(400, { message: 'Pick at least one entry first. Nothing was sent.' });
    if (f.get('yes') !== 'on') return fail(400, { message: 'Say yes to the words above the button first. Nothing was sent.' });
    if (await limited(`journal-send:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was sent. Try again in an hour.' });
    try { const r = await sendEntries(locals.session.accountId, id.data, e.data); return r.ok ? { done: 'Sent. It may take days before they read it. You can stop it below at any time.' } : fail(409, { message: r.reason === 'empty' ? 'One entry is too long. Take some out. Nothing was sent.' : GONE }); } catch { return fail(503, { message: DOWN }); }
  },
  no: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: OUT }); const id = Id.safeParse((await request.formData()).get('ask')); if (!id.success) return fail(400, { message: GONE });
    try { return (await sayNo(locals.session.accountId, id.data)).ok ? { done: 'You said no. That is fine, and nothing changes for your sessions.' } : fail(409, { message: GONE }); } catch { return fail(503, { message: DOWN }); }
  },
  stop: async ({ locals }) => {
    if (!locals.session) return fail(401, { message: OUT });
    try { await mayAsk(locals.session.accountId, false); return { done: 'Stopped. What you sent is closed to them, and nobody can ask you.' }; } catch { return fail(503, { message: DOWN }); }
  },
  again: async ({ locals }) => {
    if (!locals.session) return fail(401, { message: OUT });
    try { await mayAsk(locals.session.accountId, true); return { done: 'Saved. A professional who works with you may ask again. What was closed stays closed.' }; } catch { return fail(503, { message: DOWN }); }
  }
};
