import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { quarters } from '$lib/server/transparency';
import { decideReport, draft, endLink, LINK_DAYS, makeLink, NOTE, reportsFor, sendReport, sponsorsList, type No } from '$lib/server/sponsor-report';
import { NO } from '$lib/sponsor-report-says';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');
/** SP-05, N75 (F368). Admins only. The totals have passed the check before they reach this file. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'private, no-store' }); const me = admin(locals), choices = quarters(), q = url.searchParams.get('quarter') ?? '', quarter = choices.includes(q) ? q : choices[0], base = { choices, quarter, days: LINK_DAYS, most: NOTE, did: url.searchParams.get('did') };
  try {
    const sponsors = await sponsorsList(me), sponsor = sponsors.find((s) => s.id === url.searchParams.get('sponsor')) ?? sponsors[0] ?? null; if (!sponsor) return { ...base, down: false, sponsors, sponsor, all: [], live: false, totals: null };
    const all = await reportsFor(me, sponsor.id), live = all.some((r) => r.quarter === quarter && (r.state === 'waiting' || r.state === 'agreed')); return { ...base, down: false, sponsors, sponsor, all, live, totals: live ? null : await draft(me, sponsor.id, quarter) };
  } catch { return { ...base, down: true, sponsors: [], sponsor: null, all: [], live: false, totals: null }; }
};
const DOWN = 'MCSA could not save that. Look at the list to see if it went through.';
const Send = z.object({ sponsor: z.uuid(), quarter: z.string().regex(/^20\d\d-Q[1-4]$/) }), One = z.object({ sponsor: z.uuid(), id: z.uuid(), note: z.string().max(5000).catch('') });
const end = async (run: () => Promise<{ ok: true } | { ok: false; reason: No }>, sponsor: string, did: string) => {
  let r; try { r = await run(); } catch { return fail(503, { message: DOWN }); } if (!r.ok) return fail(409, { message: NO[r.reason] }); throw redirect(303, `/admin/sponsors/report?sponsor=${sponsor}&did=${did}`);
};
const one = (did: string, run: (me: ReturnType<typeof admin>, p: z.infer<typeof One>) => Promise<{ ok: true } | { ok: false; reason: No }>) => async ({ locals, request }: { locals: App.Locals; request: Request }) => {
  const me = admin(locals), p = One.safeParse(Object.fromEntries(await request.formData())); return p.success ? end(() => run(me, p.data), p.data.sponsor, did) : fail(400, { message: NO.gone });
};
export const actions: Actions = {
  send: async ({ locals, request }) => { const me = admin(locals), p = Send.safeParse(Object.fromEntries(await request.formData())); return p.success ? end(() => sendReport(me, p.data.sponsor, p.data.quarter), p.data.sponsor, 'sent') : fail(400, { message: NO.not_yet }); },
  yes: one('agreed', (me, p) => decideReport(me, p.id, 'agreed')), no: one('refused', (me, p) => decideReport(me, p.id, 'refused', p.note)), back: one('withdrawn', (me, p) => decideReport(me, p.id, 'withdrawn')), stop: one('stopped', (me, p) => endLink(me, p.id)),
  link: async ({ locals, request, url }) => {
    const me = admin(locals), p = One.safeParse(Object.fromEntries(await request.formData())); if (!p.success) return fail(400, { message: NO.gone }); let r;
    try { r = await makeLink(me, p.data.id); } catch { return fail(503, { message: DOWN }); } return r.ok ? { link: `${url.origin}/sponsors/report/${r.code}` } : fail(409, { message: NO[r.reason] });
  }
};
