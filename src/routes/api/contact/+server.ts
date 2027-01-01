import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { deleteNote, myNotes, sendNote } from '$lib/server/contact';
import { canSeal } from '$lib/server/crypto';
import { limited } from '$lib/server/ratelimit';
import { MAX_WORDS } from '$lib/contact-topics';

/** F38 (ST-27): his own notes to the team. The session decides whose. */
const NONE = { status: 401 }, FRESH = { headers: { 'cache-control': 'no-store' } };
const Body = z.object({ ref: z.uuid(), topic: z.enum(['broken', 'person', 'idea', 'other']), words: z.string().trim().min(1).max(MAX_WORDS), as: z.string().max(64).optional() }).strict();
const Gone = z.object({ id: z.uuid().optional(), ref: z.uuid().optional(), as: z.string().max(64).optional() }).strict().refine((d) => !d.id !== !d.ref);
const busy = async (what: string, me: string) => ((await limited(`contact-${what}:${me}`, 20, 60 * 60 * 1000)) ? json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 }) : null);
/** it waited on a phone, or a page stayed open, that another man uses now */
const another = (as: string | undefined, me: string) => as !== undefined && as.toLowerCase() !== me.toLowerCase();

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, NONE);
  return json({ ok: true, me: locals.session.handle, canWrite: canSeal(), notes: await myNotes(locals.session.accountId) }, FRESH);
};
export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, NONE);
  const p = Body.safeParse(await request.json().catch(() => null));
  if (!p.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if (another(p.data.as, locals.session.handle)) return json({ ok: false, reason: 'other_man' }, { status: 409 });
  const no = await busy('send', locals.session.accountId);
  if (no) return no;
  const r = await sendNote(locals.session.accountId, p.data);
  return json(r, { status: r.ok ? 200 : 409 });
};
export const DELETE: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, NONE);
  const p = Gone.safeParse(await request.json().catch(() => null));
  if (!p.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if (another(p.data.as, locals.session.handle)) return json({ ok: false, reason: 'other_man' }, { status: 409 });
  const no = await busy('delete', locals.session.accountId);
  if (no) return no;
  return json({ ok: true, deleted: await deleteNote(locals.session.accountId, p.data) });
};
