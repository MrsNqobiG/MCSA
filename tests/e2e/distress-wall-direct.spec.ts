import { randomBytes } from 'node:crypto';
import { test, expect, type APIRequestContext } from '@playwright/test';
import pg from 'pg';
import { signInAsDemoModerator, signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/**
 * L989: the wall between abuse and distress, from outside. The pages leave the buttons out; here every decision is sent straight to the server
 * for a post the review queue has (open, already read, or not yet read by the word list), and then by everybody who may never decide at all.
 */
const mark = 'dw-synthetic', HATE = { rule: 'hate', toHim: '', note: 'synthetic' };
test('no decision with a rule lands on a man whose post the review queue has, whatever is sent and whoever sends it', async ({ page, browser, baseURL }) => {
  test.setTimeout(240_000); test.skip(!process.env.PG_URL_OWNER || !(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); const headers = { origin: baseURL! }, h = 'dw_' + randomBytes(4).toString('hex'), posts: string[] = [];
  const [ac, ec, mc, nobody] = await Promise.all([0, 1, 2, 3].map(() => browser.newContext({ baseURL, ignoreHTTPSErrors: true, serviceWorkers: 'block' })));
  const one = async (sql: string, v: unknown[]) => (await db.query(sql, v)).rows[0].id as string;
  const man = await one(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'x') RETURNING id`, [h]);
  const post = async (parent: string | null = null, rally = false) => { const id = await one(`INSERT INTO operational.posts (account_id, room_id, body, parent_id, rally_opened_at) VALUES ($1, 'father', $2, $3, CASE WHEN $4 THEN now() END) RETURNING id`, [man, 'synthetic ' + h, parent, rally]); posts.push(id); return id; };
  const flag = (id: string, status = 'open') => db.query(`INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version, status) VALUES ($1, $2, 'distress', '{synthetic}', $3, $4)`, [id, man, mark, status]);
  const report = (id: string) => one(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, room_id, reason) VALUES ((SELECT id FROM operational.accounts WHERE role = 'member' AND id <> $2 LIMIT 1), 'post', $1, 'father', 'synthetic') RETURNING id`, [id, man]);
  const hold = async (id: string) => { await db.query('UPDATE operational.posts SET hidden = true WHERE id = $1', [id]); return one(`INSERT INTO operational.post_holds (post_id, kind) VALUES ($1, 'link') RETURNING id`, [id]); };
  const send = async (who: APIRequestContext, path: string, form: Record<string, string>) => (await who.post(path, { headers, form, maxRedirects: 0 })).status();
  /** what must never change: nothing said to him, no pause, no ban, nothing taken down, no report closed, no held post decided */
  const landed = async () => (await db.query(`SELECT (SELECT count(*) FROM operational.staff_notices WHERE account_id = $1)::int AS notices, (SELECT count(*) FROM operational.bans WHERE account_id = $1 AND decided_at IS NOT NULL)::int AS bans,
      (SELECT count(*) FROM operational.posts p WHERE account_id = $1 AND hidden AND NOT EXISTS (SELECT 1 FROM operational.post_holds x WHERE x.post_id = p.id))::int AS down,
      (SELECT count(*) FROM operational.reports WHERE target_ref = ANY($2) AND status <> 'open')::int AS closed, (SELECT count(*) FROM operational.post_holds x JOIN operational.posts p ON p.id = x.post_id WHERE p.account_id = $1 AND x.state <> 'waiting')::int AS let_go`, [man, posts])).rows[0];
  const NOTHING = { notices: 0, bans: 0, down: 0, closed: 0, let_go: 0 };
  try {
    const open = await post(), read = await post(), unread = await post(), held = await post(), rally = await post(null, true), word = await post(rally), asked = await post();
    await flag(open); await flag(read, 'reviewed'); await db.query('UPDATE operational.posts SET presort_due = true WHERE id = $1', [unread]); await flag(held); await flag(word);
    const reps = [await report(open), await report(read), await report(unread)], holdId = await hold(held), later = await report(asked);
    // a ban asked for while the post was an ordinary one; the review queue has it before the admin answers
    expect(await send(page.request, `/moderate/report/${later}?/ban`, { ...HATE, toHim: 'synthetic' })).toBe(200); await flag(asked);
    const ban = (await db.query('SELECT id FROM operational.bans WHERE account_id = $1', [man])).rows[0].id as string;

    const roads = (id: string): [string, Record<string, string>][] => [
      ['/moderate?/decide', { id, decision: 'removed', ...HATE }], ['/moderate?/decide', { id, decision: 'removed', ...HATE, timeout: '24' }], ['/moderate?/decide', { id, decision: 'kept', ...HATE, timeout: '24' }],
      [`/moderate/report/${id}?/step`, { step: 'warn', ...HATE }], [`/moderate/report/${id}?/step`, { step: '24', ...HATE }], [`/moderate/report/${id}?/ban`, HATE]];
    const others: [string, Record<string, string>][] = [
      ['/moderate/held?/decide', { id: holdId, seen: '', decision: 'removed', rule: 'hate', toHim: '' }], ['/moderate/unchecked?/decide', { id: word, seen: '0', decision: 'remove', rule: 'hate', toHim: '' }], ['/moderate/unchecked?/decide', { id: word, seen: '0', decision: 'keep', rule: '', toHim: '' }]];
    const burst: [string, Record<string, string>] = ['/moderate/burst?/remove', { burst: man, sure: 'yes', rule: 'hate', toHim: '', holdId, seen: '' }];
    const heldSeen = await page.request.get('/moderate/held?why=synthetic').then((r) => r.text()).then((t) => new RegExp(`name="id" value="${holdId}"[^]*?name="seen" value="([^"]*)"`).exec(t)?.[1] ?? ''); others[0][1].seen = burst[1].seen = heldSeen;

    // the moderator, whose work this is: refused as "with the review queue" (409), never as a form that was filled in badly (400)
    for (const id of reps) for (const [path, form] of roads(id)) { expect(await send(page.request, path, form), `${path} ${JSON.stringify(form)}`).toBe(409); expect(await landed(), path).toEqual(NOTHING); }
    for (const [path, form] of others) { expect(await send(page.request, path, form), path).toBe(409); expect(await landed(), path).toEqual(NOTHING); }
    const b = await page.request.post(burst[0], { headers, form: burst[1] }); expect(await b.text()).toContain('Not removed: 1 post. The review queue has it'); expect(await landed()).toEqual(NOTHING);

    // an admin may do more than a moderator, but not this
    const admin = await ac.newPage(); expect(await signInAsSyntheticAdmin(admin)).toBeTruthy(); expect(await send(admin.request, '/moderate/bans?/yes', { id: ban })).toBe(409);
    for (const [path, form] of roads(reps[0]).slice(0, 5)) expect(await send(admin.request, path, form), 'admin ' + path).toBe(409); expect(await landed()).toEqual(NOTHING);

    // everybody else: a member, a verified professional, and nobody at all. Not one of these, and not the cover either
    expect((await mc.request.post('/api/auth/signup', { headers, data: { handle: h + 'm', passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy(); expect(await signInAsSyntheticExpert(await ec.newPage())).toBeTruthy();
    const all = [...roads(reps[0]), ...others, burst, ['/moderate/bans?/yes', { id: ban }], ['/moderate?/cover', { id: reps[0] }], [`/moderate/report/${reps[0]}?/cover`, {}], ['/moderate/held?/cover', { id: holdId }], ['/moderate/burst?/cover', { holdId }], ['/moderate/burst?/hold', { id: open }]] as [string, Record<string, string>][];
    for (const [who, c] of [['a member', mc], ['a professional', ec], ['nobody signed in', nobody]] as const) for (const [path, form] of all) expect(await send(c.request, path, form), `${who} ${path}`).toBe(403);
    expect(await landed()).toEqual(NOTHING); expect((await db.query('SELECT 1 FROM operational.posts WHERE id = ANY($1) AND covered_at IS NOT NULL', [posts])).rowCount).toBe(0);

    // and the same press does work on an ordinary post of his, so a 409 above was the review queue and nothing else
    const plain = await report(await post()); expect(await send(page.request, '/moderate?/decide', { id: plain, decision: 'removed', ...HATE })).toBe(200); expect(await landed()).toEqual({ ...NOTHING, notices: 1, down: 1, closed: 1 });
  } finally {
    await db.query('DELETE FROM clinical.review_items WHERE lexicon_version = $1 AND account_ref = $2', [mark, man]); await db.query('DELETE FROM operational.bans WHERE account_id = $1', [man]); await db.query('DELETE FROM operational.reports WHERE target_ref = ANY($1)', [posts]);
    await db.query('DELETE FROM operational.accounts WHERE id = $1', [man]); await db.end(); await Promise.all([ac, ec, mc, nobody].map((c) => c.close()));
  }
});
