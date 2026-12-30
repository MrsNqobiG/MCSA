import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { currentConsents } from '$lib/server/identity';
import { checkedInToday } from '$lib/server/checkin-today';
import { getPool } from '$lib/server/db';
import { recordFailOpen } from '$lib/server/metrics';
import { myRooms } from '$lib/server/posts';
import { myCard } from '$lib/server/welcome';
import { ownThreads } from '$lib/server/care';
import { doorsFor } from '$lib/server/doors';
import gbv from '../../../../config/gbv.v0.json';

export const GET: RequestHandler = async ({ locals }) => {
  // The lookup FAILED: that isn't "signed out". `signedIn: false` made his phone forget him, so a later "I'm not safe" with no signal was not kept.
  if (!locals.session && locals.sessionUnknown) return json({ ok: false, reason: 'unavailable' }, { status: 503 });
  if (!locals.session) return json({ signedIn: false });
  try { return await his(locals.session); }
  catch { recordFailOpen('session_answer_failed'); return json({ ok: false, reason: 'unavailable' }, { status: 503 }); } // a read he needs failed: the phone asks again, and nothing is guessed (never "no consents")
};

/** A stalled clinical store must not cost him this answer: his phone stops waiting after 12 s and would take him for unknown. */
const CLINICAL_MS = 3000;
function soon<T, N>(read: () => Promise<T>, none: N, until: number): Promise<T | N> {
  let t: ReturnType<typeof setTimeout>;
  if (until <= Date.now()) return Promise.resolve(none);
  return Promise.race([read(), new Promise<N>((ok) => { t = setTimeout(() => ok(none), until - Date.now()); })]).catch(() => none).finally(() => clearTimeout(t));
}

async function his(session: NonNullable<App.Locals['session']>): Promise<Response> {
  const id = session.accountId;
  // first, so that they wait for nothing that follows, and one after the other within one limit: that store has few connections, and a request for a person needs one
  const until = Date.now() + CLINICAL_MS;
  const clinical = (async () => { const today = await soon(() => checkedInToday(id), null, until); return [today, await soon(() => ownThreads(id).then((t) => t.length > 0), null, until)] as const; })();
  const acc = (await getPool('operational').query(
    `SELECT a.deletion_requested_at, a.created_at, p.avatar_recipe, p.scene FROM operational.accounts a
       LEFT JOIN operational.profiles p ON p.account_id = a.id WHERE a.id = $1`, [id])).rows[0];
  // only WHETHER he checked in today — the value stays encrypted and is not read here
  // not known: the app keeps what it has. The clinical store being down never makes him a stranger here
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
      `SELECT 1 FROM operational.mentorship WHERE grootman_id = $1 AND status = 'active' LIMIT 1`, [id])).rowCount ?? 0) > 0;
  } catch { mentors = false; }
  const card = session.role === 'member' ? await myCard(id).catch(() => null) : null; // F11: a new man is led to his card until he shares it
  // M21: whether he has a message thread (a yes or no). Not known (null): a man keeps the way to his messages, and that page says
  // what it can't show; it never fails this answer.
  const [mine, care] = await clinical;
  return json({
    signedIn: true,
    doors: doorsFor(session, { mentors, care: care ?? session.role === 'member', newCard: card?.standing === 'open' && !card.shared }), // J1: links only; each page checks the role itself
    stats: st ? { posts: st.posts ?? 0, respectGiven: st.respect ?? 0 } : null, // null: not known (the profile shows a dash)
    handle: session.handle,
    role: session.role,
    consents: await currentConsents(id),
    avatarRecipe: acc?.avatar_recipe ?? {},
    scene: acc?.scene ?? null, // F26: the backdrop behind his avatar
    rooms: await myRooms(id),
    checkedInToday: mine,
    joinedAt: acc?.created_at ?? null, // L620: A14's "here since"
    deletionRequestedAt: acc?.deletion_requested_at ?? null
  });
}
