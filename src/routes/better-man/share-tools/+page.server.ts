import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { limited } from '$lib/server/ratelimit';
import { TOOL_SHARE, myToolShares, sendTools, stopTools } from '$lib/server/tool-share';

/** "Share with my pro" (BM-41, F364): who he works with, what he sent, and stop. His uses are counted on his phone: this page gets the count he presses Send on, and nothing else. */
const EMPTY = { pros: [], sent: [], stopped: false } as Awaited<ReturnType<typeof myToolShares>>;
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const base = { consent: TOOL_SHARE.consent, weeks: TOOL_SHARE.weeks, chartFrom: TOOL_SHARE.chartFrom };
  if (!locals.session) return { ...base, state: 'signed_out' as const, ...EMPTY };
  try { return { ...base, state: 'ok' as const, ...(await myToolShares(locals.session.accountId)) }; } catch { return { ...base, state: 'down' as const, ...EMPTY }; }
};
const Count = z.object({ from: z.iso.date(), tools: z.array(z.object({ tool: z.string().max(40), n: z.array(z.number().int().min(0).max(999)).length(TOOL_SHARE.weeks) })).min(1).max(60) });
const OUT = 'You are signed out. Sign in, then try again. Nothing was sent.', DOWN = 'MCSA didn\'t answer, so we can\'t say if that went through. Open this page again to see.';
const parsed = (s: unknown): unknown => { try { return JSON.parse(String(s ?? '')); } catch { return null; } };
export const actions: Actions = {
  send: async ({ locals, request }) => {
    if (!locals.session) return fail(401, { message: OUT }); const f = await request.formData(), to = z.uuid().safeParse(f.get('to')), c = Count.safeParse(parsed(f.get('count')));
    if (!to.success) return fail(400, { message: 'Pick who to send it to first. Nothing was sent.' });
    if (f.get('yes') !== 'on') return fail(400, { message: 'Say yes to the words above the button first. Nothing was sent.' });
    if (!c.success) return fail(400, { message: 'That count could not be read. Open this page again. Nothing was sent.' });
    if (await limited(`tools-send:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return fail(429, { message: 'That was a lot at once. Nothing was sent. Try again in an hour.' });
    try { const r = await sendTools(locals.session.accountId, to.data, c.data); return r.ok ? { done: 'Sent. Nobody watches it, and it doesn\'t change by itself. You can stop it below at any time.' } : fail(409, { message: r.reason === 'empty' ? 'That count is out of date. Open this page again. Nothing was sent.' : 'They don\'t work with you now. Nothing was sent.' }); } catch { return fail(503, { message: DOWN }); }
  },
  stop: async ({ locals }) => {
    if (!locals.session) return fail(401, { message: OUT });
    try { await stopTools(locals.session.accountId); return { done: 'Stopped. What you sent is closed to them.' }; } catch { return fail(503, { message: DOWN }); }
  }
};
