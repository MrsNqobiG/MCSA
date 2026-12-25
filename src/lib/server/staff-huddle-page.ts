import { error, fail, redirect, type Actions, type RequestEvent, type ServerLoadEvent } from '@sveltejs/kit';
import { z } from 'zod';
import cfg from '../../../config/staff-huddles.v0.json';
import { needsMfaEnrolment } from './authz';
import { limited } from './ratelimit';
import { mayEnter, readHuddle, sayInHuddle, servesAs, skipRound, takeDown, type HuddleName } from './staff-huddle';

/** F203: the load and the actions the four huddle pages share. Each page names its own huddle; the server checks him every time. */
const BACK = { moderators: { href: '/moderate', label: 'Back to the reports' }, pros: { href: '/expert', label: 'Back to your desk' }, grootmen: { href: '/grootman', label: 'Your men' } };
const OWN = { moderators: '/moderate/huddle', pros: '/expert/huddle', grootmen: '/grootman/huddle' };
async function enter(locals: App.Locals, h: HuddleName, path: string) {
  if (!locals.session) throw redirect(303, `/signin?next=${path}`);
  if (needsMfaEnrolment(locals.session)) throw redirect(303, '/mfa/enrol');
  if (!(await mayEnter(locals.session, h))) throw error(403, 'This huddle is for the people who serve in it.');
  return locals.session;
}
export const huddleLoad = (h: HuddleName) => async ({ locals, url, setHeaders }: ServerLoadEvent) => {
  const s = await enter(locals, h, url.pathname);
  setHeaders({ 'cache-control': 'no-store' });
  const [page, as] = await Promise.all([readHuddle(s, h, url.searchParams.get('before')), servesAs(s)]);
  if (!page || !as) throw error(403, 'This huddle is for the people who serve in it.');
  return { huddle: h, ...cfg.names[h], purpose: cfg.purpose, longest: cfg.longest, ...page, paged: url.searchParams.has('before'), back: BACK[as], other: h === 'all' ? { href: OWN[as], label: cfg.names[as].title } : { href: '/staff/huddle', label: cfg.names.all.title } };
};
const LOT = 'That was a lot at once. Nothing was sent. Try again in an hour.';
const Say = z.object({ body: z.string().max(cfg.longest * 2), ref: z.uuid().optional(), round: z.literal('yes').optional() });
export const huddleActions = (h: HuddleName): Actions => {
  const me = (e: RequestEvent) => enter(e.locals, h, e.url.pathname), form = async (e: RequestEvent) => Object.fromEntries(await e.request.formData());
  return {
    say: async (e) => {
      const s = await me(e), raw = await form(e), round = raw.round === 'yes', kept = { body: String(raw.body ?? '').slice(0, cfg.longest * 2), round };
      const p = Say.safeParse(raw);
      if (!p.success) return fail(400, { ...kept, message: 'That did not work. Your words are still here.' });
      try {
        if (await limited(`huddle:${s.accountId}`, 30, 60 * 60 * 1000)) return fail(429, { ...kept, message: LOT });
        const r = await sayInHuddle(s, h, p.data.body, { round, ref: p.data.ref });
        if (!r.ok) return fail(400, { ...kept, message: p.data.body.trim() ? `Keep it to ${cfg.longest} letters. Your words are still here.` : 'Write something first.' });
      } catch { return fail(503, { ...kept, message: "MCSA could not say if that was sent. Look below before you send it again. Your words are still here." }); }
      return { done: 'Sent.' };
    },
    down: async (e) => {
      const s = await me(e), id = z.uuid().safeParse((await form(e)).id);
      if (!id.success) return fail(400, { message: 'That did not work. Nothing changed.' });
      const r = await takeDown(s, h, id.data).catch(() => null);
      return r === 'ok' ? { done: 'Taken down. The words are erased.' } : fail(r ? 409 : 503, { message: r ? 'Those words are down already.' : 'MCSA could not do that. Try again.' });
    },
    skip: async (e) => {
      const s = await me(e), on = (await form(e)).on !== 'no';
      const r = await skipRound(s, h, on).catch(() => false);
      return r ? { done: on ? 'Skipped for this month. Only you can see that.' : 'The question is back.' } : fail(503, { message: 'MCSA could not save that. Try again.' });
    }
  };
};
