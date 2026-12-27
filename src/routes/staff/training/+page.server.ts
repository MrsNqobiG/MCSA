import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { noticeRead } from '$lib/server/staff-notice';
import { finishPart, sign, training, VERSION } from '$lib/server/staff-training';
import cfg from '../../../../config/moderator-training.v0.json';
import huddles from '../../../../config/staff-huddles.v0.json';

// plain page: the app's own code is not loaded here
export const csr = false;

/** N61 (L972). His own only. The right answers never reach the page before he picks. */
const staff = (locals: App.Locals) => requireStaff(locals, ['moderator', 'admin'], 'moderator role', { learning: true });
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = staff(locals), base = { purpose: huddles.purpose, goal: cfg.goal, carried: cfg.carried, outside: cfg.outside, sees: cfg.sees, words: cfg.sign, version: VERSION, locked: !!me.trainingDue };
  const id = url.searchParams.get('part'), p = cfg.parts.find((x) => x.id === id), at = cfg.parts.findIndex((x) => x.id === url.searchParams.get('did')), did = at < 0 ? null : { title: cfg.parts[at].title, why: cfg.parts[at].why };
  try {
    const [mine, notice] = await Promise.all([training(me.accountId), noticeRead(me.accountId)]);
    return { ...base, down: false, notice: !!notice?.current, signedAt: mine.signedAt, current: mine.current, of: cfg.parts.length, done: mine.done.length, did: did && mine.done.includes(cfg.parts[at].id) ? did : null,
      parts: cfg.parts.map((x) => ({ id: x.id, title: x.title, done: mine.done.includes(x.id) })), part: p ? { id: p.id, title: p.title, lines: p.lines, ask: p.ask, answers: p.answers, draft: 'unsigned' in p } : null };
  } catch { return { ...base, down: true, notice: false, signedAt: null, current: false, of: cfg.parts.length, done: 0, did: null, parts: [], part: null }; }
};
const Answer = z.object({ part: z.string().max(40), answer: z.string().regex(/^\d$/) }), Sign = z.object({ version: z.string().max(40), yes: z.literal('on') });
export const actions: Actions = {
  part: async ({ locals, request }) => {
    const me = staff(locals), p = Answer.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'Pick an answer first.' });
    let ok; try { ok = await finishPart(me.accountId, p.data.part, Number(p.data.answer)); } catch { return fail(503, { message: 'MCSA could not save that. Try again.' }); }
    if (!ok) return fail(400, { message: 'Not that one. Read the lines again and pick another answer. Nobody is told.' });
    throw redirect(303, `/staff/training?did=${p.data.part}`);
  },
  sign: async ({ locals, request }) => {
    const me = staff(locals), p = Sign.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { message: 'Tick the line first. Nothing was signed.' });
    let r; try { r = await sign(me.accountId, p.data.version); } catch { return fail(503, { message: 'MCSA could not save that. Nothing was signed. Try again.' }); }
    if (r === 'not_done') return fail(409, { message: 'Finish every part first. Nothing was signed.' });
    if (r === 'changed') return fail(409, { message: 'These words changed while your page was open. Read them again. Nothing was signed.' });
    throw redirect(303, '/staff/training');
  }
};
