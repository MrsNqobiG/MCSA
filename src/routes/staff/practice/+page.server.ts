import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { z } from 'zod';
import { requireStaff } from '$lib/server/authz';
import { clearRuns, keepRun, runs } from '$lib/server/practice-log';
import cfg from '../../../../config/moderator-guide.v0.json';
import mod from '../../../../config/moderation.v0.json';

// plain page: the app's own code is not loaded here
export const csr = false;

/**
 * MD-20 (F170, L971). Made-up reports only, and no real queue is read: his picks travel in the address (`a`, one letter each), so a practice
 * item can't end up in a real queue, or a real one here. `t`: he took the one in front of him, as in the real queue. A finished run goes in
 * his own log only when he presses "Save this run in my log".
 */
const PICK = { k: 'keep', r: 'remove', l: 'leave' } as const;
type Letter = keyof typeof PICK;
const items = cfg.practice, Whole = z.string().regex(new RegExp(`^[krl]{${items.length}}$`));
const staff = (locals: App.Locals) => requireStaff(locals, ['moderator', 'admin'], 'moderator role', { learning: true });
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  const me = staff(locals); setHeaders?.({ 'cache-control': 'no-store' });
  const a = [...(url.searchParams.get('a') ?? '')].filter((c): c is Letter => c in PICK).slice(0, items.length), taken = url.searchParams.get('t') === '1';
  const label = (id?: string) => mod.rules.find((r) => r.id === id)?.label ?? null;
  const answer = (i: number) => ({ kind: items[i].kind, text: items[i].text, picked: PICK[a[i]], best: items[i].best, why: items[i].why, rule: label((items[i] as { rule?: string }).rule) });
  const next = items[a.length], log = a.length ? [] : await runs(me.accountId).catch(() => null);
  return { a: a.join(''), of: items.length, taken, kept: url.searchParams.has('kept'), log, last: a.length ? answer(a.length - 1) : null,
    item: next ? (taken ? { kind: next.kind, text: next.text, reason: next.reason } : { kind: next.kind, text: null, reason: null }) : null, all: next ? [] : a.map((_, i) => answer(i)) };
};
export const actions: Actions = {
  keep: async ({ locals, request }) => {
    const me = staff(locals), p = Whole.safeParse((await request.formData()).get('a'));
    if (!p.success) return fail(400, { message: 'Finish all of them first. Nothing was kept.' });
    try { await keepRun(me.accountId, [...p.data].filter((c, i) => PICK[c as Letter] === items[i].best).length, items.length); } catch { return fail(503, { message: 'MCSA could not keep that. Try again.' }); }
    throw redirect(303, '/staff/practice?kept');
  },
  clear: async ({ locals }) => {
    const me = staff(locals);
    try { await clearRuns(me.accountId); } catch { return fail(503, { message: 'MCSA could not clear that. Try again.' }); }
    throw redirect(303, '/staff/practice');
  }
};
