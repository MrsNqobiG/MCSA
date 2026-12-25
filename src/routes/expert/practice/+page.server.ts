import { redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { practiceOf, reachPractice, startPractice } from '$lib/server/practice';
import { STEPS } from './steps';

export const csr = false;
const pro = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const Form = z.object({ next: z.string().max(20).catch(''), run: z.string().max(40).catch('') });

/** PR-19 — a practice shift. It has no way to reach the queue or a man. Kept: when, and how far he got. */
export const load: PageServerLoad = async ({ locals, setHeaders, url }) => {
  const me = pro(locals);
  setHeaders({ 'cache-control': 'private, no-store' });
  const at = Math.max(0, STEPS.findIndex((s) => s.id === url.searchParams.get('step')));
  const runs = await practiceOf(me.accountId).catch(() => null), run = url.searchParams.get('run') ?? '';
  return { step: STEPS[at], at: at + 1, of: STEPS.length, run, saved: Boolean(runs?.some((r) => r.id === run && r.finishedAt)), runs: at === 0 ? runs : null };
};
export const actions: Actions = {
  go: async ({ locals, request }) => {
    const me = pro(locals), f = Form.parse(Object.fromEntries(await request.formData()));
    const i = STEPS.findIndex((s) => s.id === f.next);
    if (i < 1) throw redirect(303, '/expert/practice');
    // a record that can't be written never stops the practice: the last page says whether it was kept
    try { if (i === 1) f.run = await startPractice(me.accountId); else await reachPractice(me.accountId, f.run, i + 1); } catch { if (i === 1) f.run = ''; }
    throw redirect(303, `/expert/practice?step=${f.next}&run=${encodeURIComponent(f.run)}`);
  }
};
