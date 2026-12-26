import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { currentConsents } from '$lib/server/identity';
import { checkedInToday } from '$lib/server/checkin-today';
import { getPool } from '$lib/server/db';
import { myRooms } from '$lib/server/posts';
import { myCard } from '$lib/server/welcome';
import { ownThreads } from '$lib/server/care';
import { doorsFor } from '$lib/server/doors';
import gbv from '../../../../config/gbv.v0.json';

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ signedIn: false });
  const id = locals.session.accountId;
  const acc = (await getPool('operational').query(
    `SELECT a.deletion_requested_at, a.created_at, p.avatar_recipe, p.scene FROM operational.accounts a
       LEFT JOIN operational.profiles p ON p.account_id = a.id WHERE a.id = $1`, [id])).rows[0];
  // only WHETHER he checked in today — the value stays encrypted and is not read here
  const partner = await getPool('operational').query('SELECT 1 FROM operational.partners WHERE account_id = $1', [id]).then((r) => !!r.rowCount).catch(() => false); // F268: a failed read means no door
  const mine = await checkedInToday(id);
  // L601 (W2): his own counts for A14 — posts he wrote (not deleted, not demo) and Respect he gave. Counts only, no content.
  // review (L606): posts in a private Fireside or the sensitive room are not counted (the profile never names them), and a
  // failed count never takes down the session answer (the client would read him as signed out)
  let st: { posts?: number; respect?: number } | undefined;
  try {
    st = (await getPool('operational').query(
      `SELECT (SELECT count(*) FROM operational.posts WHERE account_id = $1 AND deleted_at IS NULL AND NOT is_demo
                 AND room_id <> $2 AND room_id NOT LIKE 'fs-%')::int AS posts,
              (SELECT count(*) FROM operational.reactions WHERE account_id = $1 AND kind = 'respect')::int AS respect`, [id, gbv.room.id])).rows[0];
  } catch { st = undefined; }
  // J1: whether he mentors anyone (a count only). A failed read means no "Your men" door, never a failed session answer.
  let mentors = false;
  try {
    mentors = ((await getPool('operational').query(
      `SELECT 1 FROM operational.mentorship WHERE grootman_id = $1 AND status = 'active' UNION ALL SELECT 1 FROM operational.grootman_matches WHERE grootman_id = $1 AND closed_at IS NULL LIMIT 1`, [id])).rowCount ?? 0) > 0;
  } catch { mentors = false; }
  const card = locals.session.role === 'member' ? await myCard(id).catch(() => null) : null; // F11: a new man is led to his card until he shares it
  // M21: whether he has a message thread (a yes or no). A failed read means no door, never a failed session answer.
  const care = await ownThreads(id).then((t) => t.length > 0).catch(() => false);
  return json({
    signedIn: true,
    doors: doorsFor(locals.session, { mentors, care, partner, newCard: card?.standing === 'open' && !card.shared }), // J1: links only; each page checks the role itself
    stats: st ? { posts: st.posts ?? 0, respectGiven: st.respect ?? 0 } : null, // null: not known (the profile shows a dash)
    handle: locals.session.handle,
    role: locals.session.role,
    consents: await currentConsents(id),
    avatarRecipe: acc?.avatar_recipe ?? {},
    scene: acc?.scene ?? null, // F26: the backdrop behind his avatar
    rooms: await myRooms(id),
    checkedInToday: mine,
    joinedAt: acc?.created_at ?? null, // L620: A14's "here since"
    deletionRequestedAt: acc?.deletion_requested_at ?? null
  });
};
