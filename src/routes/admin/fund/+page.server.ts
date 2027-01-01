import { randomUUID } from 'node:crypto';
import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import { canSeal, NOT_READ, NotReadable } from '$lib/server/crypto';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { decideFund, enterMoney, fundDesk } from '$lib/server/brothers-fund';

/** F15 · AD-17, the brother's fund desk. Admins only, second factor first (authz.ts). A person decides each request (Δ044). */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  const me = requireStaff(locals, ['admin'], 'admin role');
  setHeaders({ 'cache-control': 'no-store' });
  return { ...(await fundDesk(me)), ref: randomUUID(), canAnswer: canSeal() };
};

const Money = z.object({ ref: z.uuid(), rand: z.coerce.number().int().min(-1_000_000).max(1_000_000).refine((n) => n !== 0) });
const Decide = z.discriminatedUnion('outcome', [
  z.object({ id: z.uuid(), outcome: z.literal('funded'), rand: z.coerce.number().int().min(1).max(1_000_000), answer: z.string().trim().min(1).max(300) }),
  z.object({ id: z.uuid(), outcome: z.literal('declined'), rand: z.unknown().optional(), answer: z.string().max(300) })
]);
const DOWN = "MCSA didn't answer, so we can't say if that was saved. Trying again from here is safe: the same entry counts once.";
const NO_KEY = 'This server has no field key, so no answer with words can be saved now. Nothing changed. The key has to be put back first.'; // L942 ⟦COPY-UNREVIEWED⟧
export const actions: Actions = {
  money: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const p = Money.safeParse(Object.fromEntries(await request.formData()));
    if (!p.success) return fail(400, { bad: true, message: 'Type whole rands, for example 500, or -500 to correct a mistake. Nothing changed.' });
    try {
      const r = await enterMoney(me.accountId, p.data.rand, p.data.ref);
      if (r.ok) return { bad: false, message: `Saved. The balance is now R${r.balance}.` };
      return fail(409, { bad: true, message: r.reason === 'already' ? `R${r.rand} was already saved from this page. Nothing more was added.` : 'That would take the balance below zero. Nothing changed.' });
    } catch { return fail(503, { bad: true, message: DOWN }); }
  },
  decide: async ({ locals, request }) => {
    const me = requireStaff(locals, ['admin'], 'admin role');
    const raw = Object.fromEntries(await request.formData()), answer = String(raw.answer ?? '').replace(/\r\n/g, '\n').slice(0, 300).trim();
    const kept = { bad: true, id: String(raw.id ?? ''), answer };
    const p = Decide.safeParse({ ...raw, answer });
    if (!p.success) return fail(400, { ...kept, message: 'Write what he should know, and the cost in whole rands. Nothing changed.' });
    try {
      const r = await decideFund(me.accountId, p.data.id, p.data);
      if (r.ok) return { bad: false, message: 'Saved.' };
      return fail(409, { ...kept, message: { not_enough: 'The fund does not have that much. Nothing changed.', no_key: NO_KEY, needs_words: 'Write a reason he can read. Nothing changed.', not_found: 'This one was already decided, or he took it back.' }[r.reason] });
    } catch (e) { return e instanceof NotReadable ? fail(409, { ...kept, message: NOT_READ }) : fail(503, { ...kept, message: DOWN }); }
  }
};
