import { getPool } from './db';
import { huddleAt } from './crew-huddles';
import { mutedMen } from './mutes';
import { onBreak } from './grootman-break';
import { paused } from './grootman-pause';
import { askedOfMe } from './plan-backers';
import { notBlocked, notMuted } from './post-access';
import { requests } from './talk';
import { pairToday } from './today-grootman';
import { myCard } from './welcome';

/**
 * F31 (A4, C33) — the Today card on Home: what waits on HIM, and what is on today. OPERATIONAL store. It changes nothing of his (reading talk requests closes the ones that ran out).
 * It is a list of his own open things, soonest first and then oldest kind first. Nothing is ranked by behaviour, nothing
 * is counted against him, and nothing clinical is read: no check-in, no help request. The wording names no professional and
 * no topic, because Home is what the man next to him sees first.
 */
export type Waiting = { kind: 'session' | 'huddle' | 'notice' | 'talk' | 'rally' | 'cosign' | 'card'; text: string; at: string | null; href: string };
const SOON_MS = 48 * 60 * 60_000;

export async function today(accountId: string, role: string, now = new Date()): Promise<Waiting[]> {
  const op = getPool('operational');
  // two rounds of four or five, so one man opening Home never holds every connection
  const [sessions, crews, notices, asks] = await Promise.all([
    op.query(`SELECT id, starts_at FROM operational.bookings WHERE member_account_id = $1 AND status = 'confirmed' AND starts_at > $2::timestamptz - interval '1 hour' AND starts_at < $3 ORDER BY starts_at LIMIT 2`,
      [accountId, now, new Date(now.getTime() + SOON_MS)]),
    op.query(`SELECT w.id, w.huddle_weekday, w.huddle_minute, h.closed_at, h.day::text AS day FROM operational.crews w
                JOIN operational.crew_members m ON m.crew_id = w.id AND m.account_id = $1
                LEFT JOIN operational.crew_huddles h ON h.crew_id = w.id AND h.closed_at IS NOT NULL AND h.day >= ($2::timestamptz AT TIME ZONE 'Africa/Johannesburg')::date
               WHERE w.status = 'open'`, [accountId, now]),
    op.query(`SELECT count(*)::int AS n FROM operational.staff_notices WHERE account_id = $1 AND read_at IS NULL`, [accountId]),
    requests(accountId)
  ]);
  const [rallies, plans, card, muted, goals] = await Promise.all([
    op.query(`SELECT p.id FROM operational.posts p WHERE p.account_id = $1 AND p.deleted_at IS NULL AND NOT p.hidden AND p.rally_asked_at IS NOT NULL AND p.rally_answer IS NULL AND p.rally_opened_at IS NULL AND p.rally_declined_at IS NULL
                 AND EXISTS (SELECT 1 FROM operational.rally_requests q WHERE q.post_id = p.id AND q.account_id <> $1 AND ${notBlocked('$1', 'q.account_id')} AND ${notMuted('$1', 'q.account_id')}) -- one who took it back, or whom he blocked or muted since, asks nothing
               ORDER BY p.rally_asked_at LIMIT 3`, [accountId]),
    askedOfMe(accountId),
    role === 'member' ? myCard(accountId) : null,
    mutedMen(accountId),
    // GM-19: goals his men shared with him as their grootman, still with no answer. Handles only: no goal is read here
    op.query(`SELECT a.handle FROM operational.goal_shares s JOIN operational.mentorship m ON m.id = s.mentorship_id AND m.status = 'active' JOIN operational.accounts a ON a.id = s.member_id WHERE m.grootman_id = $1 AND s.answered_at IS NULL AND NOT ${onBreak('$1')} AND NOT ${paused('$1::uuid')}`, [accountId])
  ]);
  const pairs = await pairToday(accountId, now, new Date(now.getTime() + SOON_MS));
  const quiet = new Set(muted); // MS-12: nothing a muted man causes is pushed at him; it still waits in his inbox
  const list: Waiting[] = [];
  for (const b of sessions.rows) list.push({ kind: 'session', text: 'Your session', at: b.starts_at.toISOString(), href: `/bookings/confirmation?id=${b.id}` });
  for (const w of crews.rows) {
    const h = huddleAt({ weekday: w.huddle_weekday, minute: w.huddle_minute }, now);
    if (h.end <= now || w.day === h.day || h.start.getTime() - now.getTime() > SOON_MS / 2) continue;
    list.push({ kind: 'huddle', text: h.start <= now ? 'Your crew huddle is on now' : 'Your crew huddle', at: h.start.toISOString(), href: `/crews/${w.id}/huddle` });
  }
  // F403 (N52): one line per pair, for the grootman and for his man alike. It says neither who nor what for
  const near = pairs.filter((p) => !quiet.has(p.handle));
  for (const p of near) if (p.kind === 'talk') list.push({ kind: 'session', text: 'Your time to talk', at: p.at!.toISOString(), href: `/grootman/check-in/${p.pair}` });
  list.sort((a, b) => Date.parse(a.at!) - Date.parse(b.at!));
  const n = notices.rows[0].n as number;
  if (n) list.push({ kind: 'notice', text: n === 1 ? 'A moderator wrote to you' : `Moderators wrote to you ${n} times`, at: null, href: '/messages/notices' });
  const asked = asks.filter((r) => !r.mine && !quiet.has(r.handle));
  if (asked.length === 1) list.push({ kind: 'talk', text: `${asked[0].handle} asks: can we talk?`, at: null, href: `/messages/requests/${asked[0].id}` });
  else if (asked.length) list.push({ kind: 'talk', text: `${asked.length} men ask: can we talk?`, at: null, href: '/messages' });
  for (const p of rallies.rows) list.push({ kind: 'rally', text: 'Brothers want to rally on your post. Your yes or not now', at: null, href: `/rally/confirm?post=${p.id}` });
  const plan = plans.filter((p) => p.answer === null && !quiet.has(p.handle)).length;
  if (plan) list.push({ kind: 'cosign', text: plan === 1 ? 'A brother asks you to back his Plan' : `${plan} brothers ask you to back their Plans`, at: null, href: '/cosign' });
  // F402 (BM-32), F403: steps he co-signed and tasks he set are confirmed on one page, so they are one line here (the card keys a line by its page)
  const did = plans.filter((p) => p.did === 'told' && !quiet.has(p.handle)).length, tasks = near.filter((p) => p.kind === 'task').length;
  if (did + tasks) list.push({ kind: 'cosign', text: did && tasks ? `${did + tasks} things your brothers did wait for you to confirm` : tasks ? (tasks === 1 ? 'One of your men did a task. Can you confirm?' : `Your men did ${tasks} tasks. Can you confirm?`) : did === 1 ? 'A brother did the step you co-signed. Can you confirm?' : `${did} brothers did a step you co-signed. Can you confirm?`, at: null, href: '/better-man/tasks/confirm' });
  const shared = goals.rows.filter((g: { handle: string }) => !quiet.has(g.handle)).length;
  if (shared) list.push({ kind: 'cosign', text: shared === 1 ? 'One of your men asks you to co-sign a goal' : `Your men ask you to co-sign ${shared} goals`, at: null, href: '/grootman/requests' });
  for (const p of near) if (p.kind === 'time') list.push({ kind: 'talk', text: 'A time to talk was suggested to you. Say yes, or pick another', at: null, href: `/grootman/check-in/${p.pair}` });
  const wants = near.filter((p) => p.kind === 'ask').length;
  if (wants) list.push({ kind: 'talk', text: wants === 1 ? 'A man asked for a grootman. Could you walk with him?' : `${wants} men asked for a grootman. Could you walk with one?`, at: null, href: '/grootman/match' });
  if (card?.standing === 'open' && !card.shared) list.push({ kind: 'card', text: 'Your welcome card is ready. Share it, or not', at: null, href: '/welcome/card' });
  return list;
}

/**
 * F408 (ON-24): one line when a man who joined before today opens the app. How many notifications he has not read is all it adds: when
 * he was last here is not kept anywhere, so it can never say how long he was gone. "Unread", never "new": looking at them does not mark them (F410).
 */
export async function hello(accountId: string, now = new Date()): Promise<string> {
  const r = (await getPool('operational').query(
    `SELECT a.handle, (SELECT count(*)::int FROM (SELECT 1 FROM operational.notifications n WHERE n.account_id = a.id AND n.read_at IS NULL LIMIT 50) x) AS n
       FROM operational.accounts a WHERE a.id = $1 AND (a.created_at AT TIME ZONE 'Africa/Johannesburg')::date < ($2::timestamptz AT TIME ZONE 'Africa/Johannesburg')::date`, [accountId, now])).rows[0];
  if (!r) return '';
  return `Welcome back, @${r.handle}.${r.n ? ` You have ${r.n === 1 ? 'one unread notification' : `${r.n === 50 ? '50 or more' : r.n} unread notifications`}.` : ''}`;
}
