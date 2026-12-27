import { error } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { requireStaff } from '$lib/server/authz';
import { NOTE_CLOSED } from '$lib/note-words';
import { takeOut } from '$lib/server/session-notes';
import { WHEN } from '$lib/sa-time';

/** PR-28 (F352): signed notes he picked, as one file. The name of the file says nothing about whose they are. */
const Form = z.object({ notes: z.array(z.uuid()).min(1).max(50), kind: z.enum(['text', 'data']) });
export const POST: RequestHandler = async ({ locals, request }) => {
  const me = requireStaff(locals, ['expert'], 'verified expert role'), f = await request.formData(), p = Form.safeParse({ notes: f.getAll('note'), kind: f.get('kind') });
  if (!p.success) throw error(400, 'Pick at least one note. Go back and try again.');
  let r; try { r = await takeOut(me.accountId, p.data.notes); } catch { throw error(503, NOTE_CLOSED.try_later); }
  if (!r.ok) throw error(r.reason === 'none' ? 404 : 423, NOTE_CLOSED[r.reason]);
  const head = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
  if (p.data.kind === 'data') return new Response(JSON.stringify({ source: 'MCSA session notes', notes: r.notes }, null, 2), { headers: { ...head, 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="session-notes.json"' } });
  const day = (at: string) => WHEN.format(new Date(at)), line = (l: string, t: string) => `${l}\n${t}\n`;
  const text = r.notes.map((n) => [`Session with ${n.man}, ${day(n.session)}. Signed ${day(n.signedAt)}.\n`, ...n.parts.filter((x) => x.text).map((x) => line(x.label, x.text)), ...n.addedLater.map((x) => line(`Added ${day(x.at)}`, x.parts[0].text)),
    ...n.hisStatements.map((x) => line('What the man says is wrong', x.said) + (x.answer ? '\n' + line('Why the note stays as it is', x.answer) : ''))].join('\n')).join('\n' + '-'.repeat(40) + '\n\n');
  return new Response(`Session notes from MCSA. Private health information.\n\n${text}`, { headers: { ...head, 'content-type': 'text/plain; charset=utf-8', 'content-disposition': 'attachment; filename="session-notes.txt"' } });
};
