import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { MAX_CREDENTIAL_BYTES } from '$lib/server/experts';
import { limited } from '$lib/server/ratelimit';
import { LOOK_MOST, askLook, myRoleEnded, sendLapsedPaper } from '$lib/server/role-removal';

// plain page: the app's own code is not loaded here
export const csr = false;

/** PR-47, MD-25 (F183, F189, F359). For the man whose role ended or was stopped: he has no staff role now, so any signed-in man may open it and reads only his own. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) throw error(401, 'Sign in first.');
  const base = { most: LOOK_MOST, sent: url.searchParams.has('sent'), paper: url.searchParams.has('paper') };
  try { return { ...base, down: false, ended: await myRoleEnded(locals.session.accountId) }; } catch { return { ...base, sent: false, paper: false, down: true, ended: [] }; }
};
const Ask = z.object({ id: z.uuid(), words: z.string().trim().min(1).max(LOOK_MOST) });
const Paper = z.object({ id: z.uuid(), file: z.instanceof(File).refine((f) => f.size > 0 && f.size <= MAX_CREDENTIAL_BYTES) });
const NOT_SENT: Record<string, string> = { bad_type: 'That file is not a PDF, JPG or PNG. Nothing was sent.', bad_size: 'Pick a file of at most 5 MB. Nothing was sent.' };
export const actions: Actions = {
  look: async ({ locals, request }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    const f = Object.fromEntries(await request.formData()), kept = String(f.words ?? '').replace(/\r\n/g, '\n').slice(0, LOOK_MOST), p = Ask.safeParse({ id: f.id, words: kept });
    if (!p.success) return fail(400, { kept, message: 'Write what you want them to know first. Nothing was sent.' });
    if (await limited(`role-look:${locals.session.accountId}`, 10, 60 * 60 * 1000)) return fail(429, { kept, message: 'Too many tries. Your words are still here. Try again in an hour.' });
    let ok; try { ok = await askLook(locals.session.accountId, p.data.id, p.data.words); } catch { return fail(503, { kept, message: 'MCSA could not send that. Your words are still here. Try again.' }); }
    if (!ok) return fail(409, { kept, message: 'You have asked for this already, or it is not needed any more. Nothing was sent.' });
    throw redirect(303, '/staff/ended?sent');
  },
  paper: async ({ locals, request }) => {
    if (!locals.session) throw error(401, 'Sign in first.');
    if (await limited(`expert-cred:${locals.session.accountId}`, 12, 60 * 60 * 1000)) return fail(429, { kept: '', message: 'That was a lot at once. Nothing was sent. Try again in an hour.' });
    const p = Paper.safeParse(Object.fromEntries((await request.formData().catch(() => null)) ?? []));
    if (!p.success) return fail(400, { kept: '', message: NOT_SENT.bad_size });
    let r; try { r = await sendLapsedPaper(locals.session.accountId, p.data.id, p.data.file.name, Buffer.from(await p.data.file.arrayBuffer())); } catch { return fail(503, { kept: '', message: 'MCSA could not send that. Nothing changed. Try again.' }); }
    if (!r.ok) return fail(400, { kept: '', message: NOT_SENT[r.reason] ?? 'This stop is not there any more. Open this page again to see what changed.' });
    throw redirect(303, '/staff/ended?paper');
  }
};
