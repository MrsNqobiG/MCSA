import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { cut, pagesOf } from '$lib/server/http';
import { restingGrootmen } from '$lib/server/grootman-break';
import { CEILING } from '$lib/server/grootman-places';
import { pausedGrootmen } from '$lib/server/grootman-pause';
import { ENDED_PAGE, endedRoles, endRole, giveRoleBack, leavingGrootmen } from '$lib/server/grootman-step-back';
import { answerLook, looksAsked, REASON_MOST } from '$lib/server/grootman-look';
import { answerWarning, warningsGiven, warnGrootman } from '$lib/server/grootman-warn';
import { handovers, letHimChoose } from '$lib/server/grootman-handover';
import { suggest, waitingMen, withdraw } from '$lib/server/grootman-match';

/** GM-40 to GM-42 and the first part of GM-45 (F148, F149): the men who wait, and the men whose grootman is on a break. Admins
 *  only; everyone named has the read in his own log. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  const pages = pagesOf(url), { rows: ended, next } = cut(await endedRoles(me, ENDED_PAGE * pages + 1), pages, ENDED_PAGE);
  return { most: CEILING, paused: await pausedGrootmen(me), ended, next, looks: await looksAsked(me, ended.map((e) => e.grootman)), warnings: await warningsGiven(me), handovers: await handovers(), waiting: await waitingMen(me), leaving: await leavingGrootmen(me), resting: await restingGrootmen(me) };
};

const Pick = z.object({ ask: z.uuid(), grootman: z.string().trim().min(1).max(60) });
const Who = z.string().trim().min(1).max(60);
export const actions: Actions = {
  end: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role'), form = await request.formData();
    const p = z.object({ grootman: Who, note: z.string().trim().min(1).max(300), sure: z.literal('on') }).safeParse({ grootman: form.get('grootman'), note: form.get('note'), sure: form.get('sure') });
    if (!p.success) return fail(400, { message: 'Write why, and tick that you are sure. Nothing changed.' });
    return (await endRole(me, p.data.grootman, p.data.note)) ? { message: `Ended. ${p.data.grootman} and his men are told.` } : fail(409, { message: 'That is not possible any more: no report about him is open, it has ended already, or it is about you. Nothing changed.' });
  },
  /** GM-44 (F438): a warning, with a note he reads; his role and his men stay as they are */
  warn: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role'), form = await request.formData();
    const p = z.object({ grootman: Who, note: z.string().trim().min(1).max(REASON_MOST) }).safeParse(Object.fromEntries(form));
    if (!p.success) return fail(400, { message: 'Write what he should know. Nothing was sent.' });
    return (await warnGrootman(me, p.data.grootman, p.data.note)) ? { message: `Sent. ${p.data.grootman} is told. His role opens again when the last open report about him is decided.` } : fail(409, { message: 'That is not possible: no report about him is open, he was warned about this already, or it is about you. Nothing was sent.' });
  },
  warnlook: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role'), form = await request.formData();
    const p = z.object({ look: z.uuid(), outcome: z.enum(['stays', 'changes']), reason: z.string().trim().min(1).max(REASON_MOST) }).safeParse(Object.fromEntries(form));
    if (!p.success) return fail(400, { message: 'Pick an answer and write why. Nothing was sent.' });
    return (await answerWarning(me, p.data.look, p.data.outcome, p.data.reason)) ? { message: p.data.outcome === 'changes' ? 'Sent. The warning is taken back, and he is told.' : 'Sent. The warning stays, and he is told why.' } : fail(409, { message: 'That is not possible any more: it was answered already, you gave this warning, or it is about you. Nothing was sent.' });
  },
  back: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role'), p = Who.safeParse((await request.formData()).get('grootman'));
    return p.success && (await giveRoleBack(me, p.data)) ? { message: `${p.data} can walk with men again. He is told.` } : fail(409, { message: 'Nothing changed. The list below is up to date.' });
  },
  /** GM-33 (F434): the answer to a second look, by an admin who did not end the role */
  look: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role'), form = await request.formData();
    const p = z.object({ look: z.uuid(), outcome: z.enum(['stays', 'changes']), reason: z.string().trim().min(1).max(REASON_MOST) }).safeParse(Object.fromEntries(form));
    if (!p.success) return fail(400, { message: 'Pick an answer and write why. Nothing was sent.' });
    return (await answerLook(me, p.data.look, p.data.outcome, p.data.reason)) ? { message: p.data.outcome === 'changes' ? 'Sent. He can walk with men again, and starts with nobody.' : 'Sent. The decision stays, and he is told why.' } : fail(409, { message: 'That is not possible any more: it was answered, he has the role back, or you ended it yourself. Nothing was sent.' });
  },
  suggest: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role'), form = await request.formData();
    const p = Pick.safeParse({ ask: form.get('ask'), grootman: form.get('grootman') });
    if (!p.success) return fail(400, { message: 'Pick a grootman first. Nothing was sent.' });
    return (await suggest(me.accountId, p.data.ask, p.data.grootman)) ? { message: 'Sent. Both men are asked.' } : fail(409, { message: 'That pair is not possible any more. Nothing was sent. The list below is up to date.' });
  },
  /** GM-45 (F441): one man is asked whether he waits for his grootman or wants somebody else */
  choose: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role'), form = await request.formData();
    const p = z.object({ grootman: Who, man: Who }).safeParse(Object.fromEntries(form));
    return p.success && (await letHimChoose(me, p.data.grootman, p.data.man)) ? { message: `Sent. ${p.data.man} can wait, or ask for somebody else. He is not told why.` } : fail(409, { message: 'Nothing was sent: he was asked already, or his grootman is back. The list below is up to date.' });
  },
  withdraw: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role'), id = z.uuid().safeParse((await request.formData()).get('ask'));
    return id.success && (await withdraw(me.accountId, id.data)) ? { message: 'Taken back. He is waiting again.' } : fail(409, { message: 'That was already answered. The list below is up to date.' });
  }
};
