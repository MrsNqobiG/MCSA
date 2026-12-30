import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import mod from '../../../../config/moderation.v0.json';
import practice from '../../../../config/practice-shift.v0.json';
import { requireStaff } from '$lib/server/authz';
import type { Actions, PageServerLoad } from './$types';

/** MD-20 (L1155): a practice shift on made-up posts. It opens no database, so it can't touch a real queue and keeps nothing. */
const ROLES: ('moderator' | 'admin')[] = ['moderator', 'admin'];
const Pick = z.object({ pick: z.enum(['keep', 'warn', 'remove', 'leave']) });
const { items, choices } = practice, label = (id: string) => choices.find((c) => c.id === id)!.label;

export const load: PageServerLoad = ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  requireStaff(locals, ROLES, 'moderator role');
  const n = Number(url.searchParams.get('n') ?? 0), at = Number.isInteger(n) && n >= 1 && n <= items.length + 1 ? n : 0, i = items[at - 1];
  // the suggestion never goes to the page before they have decided
  return { at, of: items.length, choices, item: i ? { room: i.room, handle: i.handle, words: i.words, reported: i.reported } : null };
};

export const actions: Actions = {
  default: async ({ locals, request, url }) => {
    requireStaff(locals, ROLES, 'moderator role');
    const i = items[Number(url.searchParams.get('n')) - 1], form = Pick.safeParse(Object.fromEntries(await request.formData()));
    if (!i || !form.success) return fail(400, { message: 'Pick what you would do first.' });
    return { yours: label(form.data.pick), same: i.fits.includes(form.data.pick), ours: i.fits.map(label), rule: mod.rules.find((r) => r.id === i.rule)?.label ?? null, why: i.why, draft: 'clinician' in i };
  }
};
