import { fail } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { getPool } from '$lib/server/db';
import { limited } from '$lib/server/ratelimit';
import { fileReport } from '$lib/server/reports';
import { REPORT_CATEGORIES, buildReportReason } from '$lib/safety-tools.js';

/** F218: he reports a professional. The same report, limit and queue as POST /api/reports; there was no way to do it for a professional. */
const NOTE = 200;
const professional = async (who: string) => (await getPool('operational').query(`SELECT handle FROM operational.accounts WHERE lower(handle) = lower($1) AND role = 'expert'`, [who])).rows[0]?.handle as string | undefined;
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const none = { signedIn: Boolean(locals.session), down: false, who: null as string | null, most: NOTE, rules: REPORT_CATEGORIES };
  if (!locals.session) return none;
  try { return { ...none, who: (await professional((url.searchParams.get('who') ?? '').slice(0, 64))) ?? null }; } catch { return { ...none, down: true }; }
};
const Form = z.object({ rule: z.string().max(40), note: z.string().trim().max(NOTE) });
export const actions: Actions = {
  default: async ({ locals, url, request }) => {
    const f = await request.formData(), kept = { rule: String(f.get('rule') ?? ''), note: String(f.get('note') ?? '').slice(0, NOTE + 1) };
    if (!locals.session) return fail(401, { ...kept, message: 'Not sent: you are signed out. Sign in, then send it again.' });
    const p = Form.safeParse(kept), reason = p.success ? buildReportReason(p.data.rule, p.data.note) : null;
    if (!reason) return fail(400, { ...kept, message: `Not sent: pick the rule that fits best, and keep your note under ${NOTE} letters.` });
    if (await limited(`report:${locals.session.accountId}`, 30, 60 * 60 * 1000)) return fail(429, { ...kept, message: 'Not sent: too many reports in the last hour. Try again later. Help is always open.' });
    let ok; try {
      const who = await professional((url.searchParams.get('who') ?? '').slice(0, 64));
      ok = !!who && (await fileReport(locals.session.accountId, { kind: 'member', ref: who, reason })).ok;
    } catch { return fail(503, { ...kept, message: "MCSA didn't answer, so we can't say if it was sent. Your words are still here. Send it again: it counts once." }); }
    return ok ? { sent: true } : fail(404, { ...kept, message: 'Not sent: that professional is not on MCSA any more.' });
  }
};
