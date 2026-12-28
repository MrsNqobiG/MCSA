import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { requireStaff, isPendingExpert } from '$lib/server/authz';
import { MODES } from '$lib/server/bookings';
import { EXPERT_LANGUAGES, saveShown, shownProfile, type ShownWhy } from '$lib/server/experts';
import type { Actions, PageServerLoad } from './$types';

/** N49 (L1148): what men see of a verified professional. Plain form: works with no scripts. */
const Shown = z.object({ how: z.string().max(4000), languages: z.array(z.string().max(20)).max(20), modes: z.array(z.string().max(8)).max(3) });
// ⟦COPY-UNREVIEWED⟧
const WHY: Record<ShownWhy, string> = {
  language: 'Pick at least one language.', mode: 'Pick at least one way to talk.', long: 'Keep "How I work" to 400 letters or fewer.',
  contact: 'Take out the number, link or email address. Men book and write to you here, so nobody has to share a contact.', not_verified: "Your account isn't verified, so nothing was saved."
};
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  return { handle: me.handle, now: await shownProfile(me.accountId), languages: EXPERT_LANGUAGES, modes: MODES };
};

export const actions: Actions = {
  default: async ({ locals, request }) => {
    const me = requireStaff(locals, ['expert'], 'verified expert role'), form = await request.formData();
    const parsed = Shown.safeParse({ how: String(form.get('how') ?? ''), languages: form.getAll('languages'), modes: form.getAll('modes') });
    if (!parsed.success) return fail(400, { message: 'Check what you filled in, then save again.', typed: null });
    const res = await saveShown(me.accountId, parsed.data);
    return res.ok ? { saved: true } : fail(400, { message: WHY[res.reason], typed: parsed.data });
  }
};
