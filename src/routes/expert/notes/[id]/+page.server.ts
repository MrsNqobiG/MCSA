import { error, fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';
import type { Actions, PageServerLoad } from './$types';
import { isPendingExpert, requireStaff } from '$lib/server/authz';
import { NOTE_CLOSED, NOTE_NOT_SAVED } from '$lib/note-words';
import { addToNote, FORMS, MOST, noteDoor, openNote, saveNote, type FormName } from '$lib/server/session-notes';

export const csr = false;
/** PR-26 (F352): one session's note. Loading opens nothing: only Open does, and it is counted and logged first. */
const expert = (locals: App.Locals) => requireStaff(locals, ['expert'], 'verified expert role');
const UNSURE = 'MCSA didn\'t answer, so we can\'t say if that was saved. Your words are still below. Copy them, then open the note again to see.';
export const load: PageServerLoad = async ({ locals, params, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (isPendingExpert(locals.session)) throw redirect(303, '/?screen=pro3');
  const me = expert(locals), form: FormName = url.searchParams.get('form') === 'later' ? 'later' : 'first', base = { form, forms: Object.entries(FORMS).map(([id, f]) => ({ id, name: f.name })), labels: FORMS[form].parts, most: MOST.part };
  let d; try { d = await noteDoor(me.accountId, params.id); } catch { return { ...base, down: true, handle: '', at: new Date(0), state: 'none' as const }; }
  if (!d) throw error(404, 'There is no session of yours here, or it hasn\'t started yet.');
  return { ...base, down: false, handle: d.handle, at: d.at, state: d.state };
};
const Save = z.object({ form: z.enum(['first', 'later']), sign: z.boolean(), seen: z.iso.datetime().or(z.literal('')) });
export const actions: Actions = {
  open: async ({ locals, params }) => {
    const me = expert(locals); let r; try { r = await openNote(me.accountId, params.id); } catch { return fail(503, { message: NOTE_CLOSED.try_later }); }
    if (!r.ok) return fail(r.reason === 'none' ? 404 : 423, { message: NOTE_CLOSED[r.reason] });
    return r.note.signedAt ? { note: r.note } : { draft: { labels: r.note.parts.map((p) => p.label), texts: r.note.parts.map((p) => p.text), seen: r.note.savedAt, form: (Object.keys(FORMS) as FormName[]).find((k) => FORMS[k].parts[0] === r.note.parts[0].label) ?? 'first' } };
  },
  save: async ({ locals, params, request }) => {
    const me = expert(locals), f = await request.formData(), p = Save.safeParse({ form: f.get('form'), sign: f.get('do') === 'sign', seen: f.get('seen') ?? '' });
    if (!p.success) return fail(400, { message: NOTE_NOT_SAVED.none });
    const labels = FORMS[p.data.form].parts, texts = labels.map((_, i) => String(f.get(`t${i}`) ?? '')), draft = { labels, texts, seen: p.data.seen, form: p.data.form };
    let r; try { r = await saveNote(me.accountId, params.id, { ...p.data, texts }); } catch { return fail(503, { message: UNSURE, draft }); }
    if (!r.ok) return fail(r.reason === 'moved' ? 409 : 400, { message: NOTE_NOT_SAVED[r.reason], draft });
    return p.data.sign ? { ok: true, message: 'Signed and locked. You can still add to it, but not change it.' } : { ok: true, message: 'Draft saved. It is not signed yet.', draft: { ...draft, seen: r.savedAt } };
  },
  add: async ({ locals, params, request }) => {
    const me = expert(locals), words = String((await request.formData()).get('words') ?? ''); let r; try { r = await addToNote(me.accountId, params.id, words); } catch { return fail(503, { message: UNSURE, words }); }
    return r.ok ? { ok: true, message: 'Added and signed.' } : fail(400, { message: NOTE_NOT_SAVED[r.reason], words });
  }
};
