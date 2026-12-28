import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { LEAST, NOTE, decide, draft, groupsIn, quarters, reports, send } from '$lib/server/transparency';

// plain page: the app's own code is not loaded here
export const csr = false;
const admin = (locals: App.Locals) => requireStaff(locals, ['admin'], 'admin role');

/** N69 (F230). Admins only. The numbers have passed the disclosure check before they reach this file. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = admin(locals), choices = quarters(), asked = url.searchParams.get('quarter') ?? '', quarter = choices.includes(asked) ? asked : choices[0];
  const base = { choices, quarter, least: LEAST, most: NOTE, did: url.searchParams.get('did') };
  try {
    const all = (await reports(me)).map((r) => ({ ...r, groups: groupsIn(r.figures) })), live = all.some((r) => r.quarter === quarter && (r.state === 'waiting' || r.state === 'agreed'));
    const figures = live ? null : await draft(me, quarter); return { ...base, down: false, all, live, figures, groups: figures ? groupsIn(figures) : [] };
  } catch { return { ...base, down: true, all: [], live: false, figures: null, groups: [] }; }
};
const SAY = {
  already: 'A report for these months is already waiting or agreed. Nothing was sent.', not_yet: 'Pick a quarter that is over. Nothing was sent.', gone: 'This was decided or taken back already. Nothing changed.',
  own: 'You sent this one, so a different admin must decide. Nothing changed.', bad_request: 'Write why not first. Nothing changed.'
};
const Send = z.object({ quarter: z.string().regex(/^20\d\d-Q[1-4]$/) }), Id = z.object({ id: z.uuid(), note: z.string().max(400).default('') });
const end = async (run: () => Promise<'ok' | keyof typeof SAY>, did: string) => {
  let r; try { r = await run(); } catch { return fail(503, { message: 'MCSA could not save that. Look at the list below to see if it went through.' }); }
  if (r !== 'ok') return fail(409, { message: SAY[r] });
  throw redirect(303, `/admin/transparency?did=${did}`);
};
const answer = (outcome: 'agreed' | 'refused' | 'withdrawn') => async ({ locals, request }: { locals: App.Locals; request: Request }) => {
  const me = admin(locals), p = Id.safeParse(Object.fromEntries(await request.formData()));
  return p.success ? end(() => decide(me, p.data.id, outcome, p.data.note), outcome) : fail(400, { message: SAY.gone });
};
export const actions: Actions = {
  send: async ({ locals, request }) => { const me = admin(locals), p = Send.safeParse(Object.fromEntries(await request.formData())); return p.success ? end(() => send(me, p.data.quarter), 'sent') : fail(400, { message: SAY.not_yet }); },
  yes: answer('agreed'), no: answer('refused'), back: answer('withdrawn')
};
