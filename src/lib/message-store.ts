/**
 * message-store.ts — F20: his inbox as he last saw it, and what he sent, deleted or switched with no signal. On this phone
 * only, encrypted (private-store.js), gone at log-out and account deletion. A19: "last-seen list encrypted; new messages queue".
 * Kept: each conversation's name, time and last line, and his read-receipts switch. Never what is inside a conversation.
 *
 * One road for every change: it is kept first, then sent, oldest first, by one sender at a time across tabs. So nothing is
 * lost when an answer is, nothing overtakes, and what he takes back can't be on its way. A message keeps its first reference:
 * one that did land is never sent twice.
 * Whose it is: every record carries a handle; the server refuses it if another man is signed in (`as`); and `onlyFor()` drops
 * everyone else's records as soon as the server says who is signed in here. After a real "signed out" nothing is shown.
 * Nothing comes back after log-out: log-out clears this phone's marker (private-store.js), and a page that started before it
 * may not write any more until the server has named a man again to a request made after it.
 */
import { owes } from './log-out-owed.js';
import { belongsTo, inTurn, nobodyYet, notHim, privateStore } from './private-store.js';
import { read, send, type Sent } from './recovered-client';
import { deleteMessage, removeThread, sendMessage, setReceipts, type Row } from './talk-client';

type Seen = { kind: 'seen'; who: string; at: number; threads: Row[]; unlocked: boolean };
type Known = { kind: 'known'; who: string; at: number; on: boolean };
type Out = { kind: 'out'; who: string };
/** F30: what keeps him safe (N10, MS-12, MS-14, N9). It waits like a message does, and goes before any message. */
/** `no`: the server refused it after he had left the page; he is told once (app-notice.ts) */
export type Safe = { kind: 'block' | 'mute'; who: string; at: number; handle: string; on: boolean; no?: string }
  | { kind: 'report'; who: string; at: number; about: 'post' | 'member' | 'dm' | 'shoutout'; ref: string; roomId: string | null; reason: string | null; no?: string }
  | { kind: 'note'; who: string; at: number; ref: string; topic: string; words: string; no?: string; tried?: boolean; gone?: boolean; full?: boolean }; // F38: a note to the team. `tried`: it may have landed; `gone`: he took it back after that; `full`: he has five waiting for an answer, so only the page itself tries again
type Men = { kind: 'men'; who: string; at: number; list: 'block' | 'mute'; handles: string[] };
/** F31 (A4): the newest page of Home as he last saw it, without rooms that say something about him */
type Posts = { kind: 'posts'; who: string; at: number; list: { handle: string; roomId: string }[] };
export type Waiting = { kind: 'send'; who: string; thread: string; handle: string; at: number; ref: string; body: string; /** F108: the share card goes with the words, also when they wait */ card?: string; no?: string }
  | { kind: 'delete'; who: string; thread: string; handle: string; at: number; message: string; no?: string }
  | { kind: 'receipts'; who: string; at: number; on: boolean; no?: string };
export type Kept = Waiting & { id: number };
export type OnPhone = { who: string; at: number; threads: Row[]; unlocked: boolean; on: boolean | null; waiting: Kept[] };
/** what one run did: the messages that went (to show until they load), deletes, refusals, what still waits, and why it stopped or held back ('' = it didn't) */
export type Went = { sent: Extract<Kept, { kind: 'send' }>[]; deleted: number; refused: number; left: number; why: string; done: number[] };

const store = privateStore('mcsa-messages');
let dead = false; // the browser never answered for this store: don't make him wait for it again on this page
const guard = async <T>(job: () => Promise<T>): Promise<T> => {
  if (dead) throw new Error('no answer');
  try { return await job(); } catch (e) { if (e instanceof Error && e.message === 'no answer') dead = true; throw e; }
};
/** F32: a post on its way (`no`: the server's reason; `tried`: it may have landed; `gone`: he took it back after that), and the one he has not finished. post-store.ts */
export type Post = { kind: 'post'; who: string; at: number; post: { roomId: string; body: string; rally?: boolean; visibility?: string; repliesClosed?: boolean; clientRef: string; /** F108: the share card */ card?: string }; room: string; no?: string; tried?: boolean; gone?: boolean };
export type Draft = { kind: 'draft'; who: string; at: number; text: string; room: string | null; visibility: string; closed: boolean; rally: boolean };
type Any = Seen | Known | Out | Waiting | Safe | Men | Posts | Post | Draft;
export const rows = () => guard(async () => (await store.list()).records as unknown as { id: number; value: Any }[]);
export const change = <T>(job: () => Promise<T>): Promise<T> => inTurn('mcsa-messages', () => guard(job));
export const sending = <T>(job: () => Promise<T>): Promise<T> => inTurn('mcsa-messages-send', job);
const waits = (v: Any): v is Waiting => v.kind === 'send' || v.kind === 'delete' || v.kind === 'receipts';
/** the same thing asked for: one message, one delete, or his one switch */
const same = (a: Any, b: Waiting): boolean => a.who === b.who && ((a.kind === 'send' && b.kind === 'send' && a.ref === b.ref)
  || (a.kind === 'delete' && b.kind === 'delete' && a.message === b.message) || (a.kind === 'receipts' && b.kind === 'receipts'));
const MARK = 'mcsa.journal.mark.v1', OFF = 'mcsa.messages.off.v1', OWED = 'owed:';
const local = <T>(job: () => T, blocked: T): T => { try { return job(); } catch { return blocked; } };
const marked = () => local(() => localStorage.getItem(MARK), null);
/** F284: the last man's log-out was owed when this page opened or when it last asked: MCSA may have answered as him. Nothing is kept until an answer to
 *  a question asked after it, however late the old one lands. */
let late = owes('o');
/** taken before a request goes; its answer may be kept only if nobody logged out in between. Asked while a log-out is owed: a mark that is like no other */
export const mark = (): string | null => local(() => { if (owes('o')) { late = true; return OWED + crypto.randomUUID(); } if (!marked()) localStorage.setItem(MARK, crypto.randomUUID()); return marked(); }, null);
/** the signed-in life this page may write in; a real answer from the server renews it (onlyFor). `told`: one already has */
let life = marked(), told = false;
/** a "receipts off" waits: no name and no words, only that. It is read before any conversation, so a slow store can't hide it. */
const offWaits = () => local(() => localStorage.getItem(OFF) !== null, true);
const setOff = (on: boolean) => local(() => { if (on) localStorage.setItem(OFF, '1'); else localStorage.removeItem(OFF); }, undefined);
const add = async (value: Any) => {
  // F284: only the seal that hides what is here goes in then ('out': no name, no words)
  if (marked() !== life || (value.kind !== 'out' && (late || owes('o')))) throw new Error('logged out');
  await store.add(value);
  if (marked() !== life) { await store.wipe(); throw new Error('logged out'); } // it happened while this was written
};
export const put = async (is: (v: Any) => boolean, value: Any) => { const old = (await rows()).filter((r) => is(r.value)); await add(value); for (const r of old) await store.remove(r.id); };

/** The server has said who is signed in on this phone (null: nobody). Another man's records go; with nobody, his stay sealed and unshown. */
export function onlyFor(who: null): Promise<void>;
export function onlyFor(who: string, at: string | null): Promise<void>;
export function onlyFor(who: string | null, at: string | null = null): Promise<void> {
  if (who && at?.startsWith(OWED)) return Promise.resolve(); // F284: MCSA's answer about the man who is leaving: it names nobody here and unseals nothing
  // F281: `at` is the phone's number from before MCSA was asked. Another one now, or a log-out still owed: that answer is from before he left, and names nobody
  const stands = () => at === marked() && !owes('o');
  // G94: at once, before the slow sorting below. What he does from here on is his: it carries his name, and add() still checks for a log-out.
  if (who) {
    his = low(who);
    if (stands()) { life = at; late = false; told = true; said = who; }
    else if (!told) life = null; // asked before a log-out: this page started after it and has no life to write in
  }
  const now = (async () => { if (who) await named(who, stands).catch(() => {}); return sortOut(who, at, stands); })();
  naming = Promise.allSettled([naming, now]);
  return now;
}
/** G81: the last man the server named on this page, and the sorting out that is still going on. `said`: his handle as the server writes it, from an answer that stood */
let his = '', said = '', naming: Promise<unknown> = Promise.resolve();
/** Until that sorting is done this page may keep nothing (add). On a slow phone he can press before then: wait for it, but not
 *  for ever. If it takes longer, or another man is here now, nothing is kept and he is told what we know. */
export async function mayKeep(who: string) {
  // F77: first for the answer that names him, then for the sorting; 2.5 seconds for both together
  if (late || life === null || life !== marked()) await Promise.race([namedSoon(1500).then(() => naming), new Promise((ok) => setTimeout(ok, 2500))]);
  if (his && his !== low(who)) throw new Error('another man');
}
/** F37: his journal, goals, courses and growth are his own too. The first time, what is here may still be the last man's, whose messages say so. */
async function named(who: string, stands: () => boolean) {
  const last = nobodyYet() ? (await rows().catch(() => [])).find((r) => r.value.who)?.value.who : undefined;
  if (last && last !== who) await belongsTo(last, stands);
  await belongsTo(who, stands);
}
/** F77: the first time on this phone (or since a log-out) nothing can be kept until the server's answer has named him here.
 *  That takes a moment. What he does in that moment waits for it, for at most `ms`, instead of being dropped as "not kept". */
const waitingToBeNamed: (() => void)[] = [];
const namedSoon = (ms: number): Promise<void> => (marked() === life ? Promise.resolve() : new Promise<void>((ok) => { waitingToBeNamed.push(ok); setTimeout(ok, ms); }));
const sortOut = (who: string | null, at: string | null, stands: () => boolean): Promise<void> => change(async () => {
  if (who !== null) { if (!stands()) return; life = at; late = false; said = who; for (const go of waitingToBeNamed.splice(0)) go(); } // a late answer sorts nothing either: somebody else may be here by now
  const all = await rows();
  if (who === null) { if (all.length && !all.some((r) => r.value.kind === 'out')) await add({ kind: 'out', who: '' }); return; }
  for (const r of all) if (r.value.kind === 'out' || r.value.who !== who) { await store.remove(r.id); if (r.value.kind === 'receipts') setOff(false); }
});
/** the server says it is another man's session: everything of this one goes */
export const drop = (who: string) => change(async () => { for (const r of await rows()) if (r.value.who === who) await store.remove(r.id); setOff(false); });
export const keepInbox = async (who: string, threads: Row[], unlocked: boolean, at: string | null): Promise<void> => {
  await onlyFor(who, at);
  await change(() => put((v) => v.kind === 'seen', { kind: 'seen', who, at: Date.now(), threads, unlocked }));
};
const know = (who: string, on: boolean) => change(() => put((v) => v.kind === 'known', { kind: 'known', who, at: Date.now(), on }));
export const keepSwitch = async (who: string, on: boolean, at: string | null): Promise<void> => { await onlyFor(who, at); await know(who, on); };

const mine = (all: { id: number; value: Any }[], who: string): Kept[] =>
  all.flatMap((r) => (waits(r.value) && r.value.who === who ? [{ ...r.value, id: r.id }] : [])).sort((a, b) => a.id - b.id); // the order he did them in, whatever the phone's clock says
export const waitingFor = async (who: string): Promise<Kept[]> => mine(await rows(), who);
/** What this phone has without asking the server. null: nothing, the last real answer was "signed out", or another man is here now. */
export async function onPhone(): Promise<OnPhone | null> {
  const all = await rows(), who = all.find((r) => r.value.who)?.value.who;
  if (!who || all.some((r) => r.value.kind === 'out') || (await notHim(who))) return null; // F299: what the last man kept is not shown to who is here now, and nothing goes under his name
  const seen = all.map((r) => r.value).find((v): v is Seen => v.kind === 'seen' && v.who === who), known = all.map((r) => r.value).find((v): v is Known => v.kind === 'known' && v.who === who);
  const gone = new Set(all.flatMap((r) => (r.value.kind === 'block' && r.value.on && !r.value.no ? [low(r.value.handle)] : [])));
  return { who, at: seen?.at ?? 0, threads: (seen?.threads ?? []).filter((t) => !gone.has(low(t.handle))), unlocked: seen?.unlocked ?? false, on: known?.on ?? null, waiting: mine(all, who) };
}

const low = (h: string) => h.toLowerCase();
const isSafe = (v: Any): v is Safe => v.kind === 'block' || v.kind === 'mute' || v.kind === 'report' || v.kind === 'note';
const sameSafe = (a: Any, b: Safe): boolean => a.who === b.who && (a.kind === 'report' && b.kind === 'report' ? a.about === b.about && a.ref === b.ref && a.reason === b.reason
  : a.kind === 'note' && b.kind === 'note' ? a.ref === b.ref : isSafe(a) && a.kind === b.kind && 'on' in a && 'on' in b && low(a.handle) === low(b.handle));
const safeRows = async (who: string) => (await rows()).flatMap((r) => (isSafe(r.value) && !r.value.no && r.value.who === who ? [{ id: r.id, value: r.value }] : [])).sort((a, b) => +(a.value.kind === 'note') - +(b.value.kind === 'note') || a.id - b.id); // what keeps him safe never waits behind a note
/** something of this kind waits on this phone: +layout.svelte then sends it from whatever page he is on. No name, no words. */
const LATER = 'mcsa.later.v1';
/** `fresh`: something new was kept just now, so +layout.svelte starts its few tries again; a run that found old things waiting must not */
export const setLater = (on: boolean, fresh = false) => local(() => { if (on) { localStorage.setItem(LATER, '1'); if (fresh) dispatchEvent(new Event('mcsa:later')); } else localStorage.removeItem(LATER); }, undefined);
const goSafe = (f: typeof fetch, w: Safe): Promise<Sent> => {
  const as = w.who ? { as: w.who } : {}; // the server refuses it if another man is signed in by then
  return w.kind === 'report' ? send(f, 'POST', '/api/reports', { kind: w.about, ref: w.ref, roomId: w.roomId, reason: w.reason, ...as })
    : w.kind === 'note' ? w.gone ? send(f, 'DELETE', '/api/contact', { ref: w.ref, ...as }) : send(f, 'POST', '/api/contact', { ref: w.ref, topic: w.topic, words: w.words, ...as })
    : w.kind === 'block' ? send(f, 'POST', '/api/dm', { block: w.handle, on: w.on, ...as }) : send(f, 'POST', '/api/mutes', { handle: w.handle, on: w.on, ...as });
};
/** how each one ended on this page, whichever run sent it, so nobody has to guess from a missing row */
const ended = new Map<number, { ok: Record<string, unknown> } | { no: string }>();
export const later = () => change(async () => setLater((await rows()).some((r) => (isSafe(r.value) && !(r.value.kind === 'note' && (r.value.no || r.value.full))) || (r.value.kind === 'post' && !r.value.no))));
/** inside change(): this record goes, or carries what is new about it */
export const mend = (id: number, now: { no?: string; tried?: boolean } | null): Promise<unknown> => (now === null ? store.remove(id) : store.update(id, (v) => ({ ...v, ...now })));
/** oldest first, inside the one sender's turn. Sending one twice changes nothing on the server, so an answer that got lost is no harm. */
async function safeRun(f: typeof fetch, who: string, tried = new Set<number>()): Promise<string> {
  let why = '';
  for (const { id } of await safeRows(who)) {
    if (tried.has(id)) continue;
    tried.add(id);
    const w = (await safeRows(who)).find((r) => r.id === id)?.value; // read again: changed since is not sent
    if (!w) continue;
    if (w.kind === 'note' && !w.tried) await change(() => store.update(id, (v) => ({ ...v, tried: true }))); // written before it goes: an answer can get lost
    const r = await goSafe(f, w);
    if (r.ok) { ended.set(id, { ok: r.body }); await change(() => store.remove(id)); continue; }
    why = r.reason;
    if (r.reason === 'signed_out') await onlyFor(null).catch(() => {}); else if (r.reason === 'other_man') await drop(who);
    if (STOP.has(r.reason)) break;
    if (r.reason === 'too_many') await change(() => store.update(id, (v) => ({ ...v, full: true })));
    if (FINAL.has(r.reason)) { ended.set(id, { no: r.reason }); await change(() => store.update(id, (v) => ({ ...v, no: r.reason }))); }
  }
  await later();
  return why;
}
export type SafeDone = { state: 'done' | 'waits' | 'refused' | 'unkept'; reason: string; body: Record<string, unknown> };
/** He blocks, mutes or reports: kept first, then sent. With no signal it waits, and his own phone hides the man at once. */
export async function actSafe(f: typeof fetch, w: Safe): Promise<SafeDone> {
  let id: number | undefined;
  try {
    if (!w.who) throw new Error('nobody known');
    await mayKeep(w.who);
    id = await change(async () => {
      await put((v) => sameSafe(v, w), w);
      setLater(true, true);
      if ('on' in w && w.on) for (const r of await rows()) if (r.value.kind === 'posts') await store.update(r.id, (v) => ({ ...v, list: (v as Posts).list.filter((p) => low(p.handle) !== low(w.handle)) }));
      // what still waits for a man he blocks never goes, not even after he unblocks him: it says so in his inbox
      if (w.kind === 'block' && w.on) for (const r of await rows()) if (r.value.kind === 'send' && r.value.who === w.who && low(r.value.handle) === low(w.handle)) await store.update(r.id, (v) => ({ ...v, no: 'blocked' }));
      return (await safeRows(w.who)).find((r) => sameSafe(r.value, w))?.id;
    });
  } catch {
    const r = await goSafe(f, w);
    return r.ok ? { state: 'done', reason: '', body: r.body } : { state: r.reason === 'offline' ? 'unkept' : 'refused', reason: r.reason, body: {} };
  }
  try {
    if (w.kind === 'block' && w.on) await inbox((all) => all.filter((t) => low(t.handle) !== low(w.handle))).catch(() => {});
    const why = await sending(() => safeRun(f, w.who)), end = id !== undefined ? ended.get(id) : undefined;
    if (end && 'ok' in end) return { state: 'done', reason: '', body: end.ok };
    if (end) { await change(() => store.remove(id!)); await later(); return { state: 'refused', reason: end.no, body: {} }; } // he is told here
    if (why === 'other_man') return { state: 'refused', reason: why, body: {} };
    if (!(await safeRows(w.who)).some((r) => r.id === id)) return { state: 'unkept', reason: 'gone', body: {} }; // another tab sent it, changed it or logged out: this page can't say which
    if (why !== 'signed_out') return { state: 'waits', reason: why, body: {} };
    if (id !== undefined) { const gone = id; await change(() => store.remove(gone)); await later(); }
    return { state: 'refused', reason: 'signed_out', body: {} };
  } catch { return { state: 'waits', reason: '', body: {} }; } // it was kept; the store stopped answering since
}
/** what waits goes, from any page, as soon as there is an answer. true: the server refused one, and he has not been told yet */
export async function sendLater(f: typeof fetch): Promise<boolean> {
  const all = await rows(), who = all.find((r) => isSafe(r.value))?.value.who;
  if (!who) { await later(); return false; }
  if (all.some((r) => r.value.kind === 'out')) return false;
  await sending(() => safeRun(f, who));
  return (await rows()).some((r) => isSafe(r.value) && r.value.kind !== 'note' && r.value.who === who && !!r.value.no);
}
/** F38: what he wrote to the team that has not gone, but for the ones the server has (`there`): those leave the phone */
export async function notesWaiting(who: string, there: string[] = []) {
  await change(async () => { for (const { id, value: v } of await rows()) if (v.kind === 'note' && !v.gone && there.includes(v.ref)) await store.remove(id); });
  await later();
  return (await rows()).flatMap(({ id, value: v }) => (v.kind === 'note' && !v.gone && v.who === who ? [{ id, at: v.at, topic: v.topic, words: v.words, no: !!v.no }] : [])).sort((a, b) => a.id - b.id);
}
/** He takes one back. 'never': it was never sent. 'done': the server has none of it now. 'waits': it goes from there too, if it got there, when there is an answer. */
export async function dropNote(f: typeof fetch, who: string, id: number): Promise<'never' | 'done' | 'waits'> {
  return sending(async () => {
    const it = (await rows()).find((r) => r.id === id)?.value;
    if (it?.kind !== 'note') return 'done';
    if (!it.tried) { await change(() => store.remove(id)); await later(); return 'never'; }
    await change(async () => { await store.update(id, ({ no: _no, full: _full, ...v }) => ({ ...v, words: '', gone: true })); setLater(true, true); });
    await safeRun(f, who);
    return (await rows()).some((r) => r.id === id) ? 'waits' : 'done';
  });
}
/** he has read that */
export const toldRefused = async (): Promise<void> => { await change(async () => { for (const r of await rows()) if (isSafe(r.value) && r.value.kind !== 'note' && r.value.no) await store.remove(r.id); }); await later(); };
/** Who is signed in here: what the server says, or with no answer the man this phone keeps messages for. '': nobody can say. */
export async function whoHere(f: typeof fetch): Promise<string> {
  const at = mark(), kept = (await onPhone().catch(() => null))?.who ?? '';
  // F299: nothing of his is kept yet, but the server named him on this page, and he is still the man here
  const known = kept || (said && !late && life !== null && life === marked() && !(await notHim(said).catch(() => true)) ? said : '');
  const asked = (async () => {
    const r = await read(f, '/api/dm/receipts');
    if (r.state === 'ok') { const who = String(r.body.me); await onlyFor(who, at).catch(() => {}); return who; }
    if (r.state === 'signed_out') { await onlyFor(null).catch(() => {}); return ''; }
    return known;
  })();
  // a line that hangs must not keep what he does from being kept: the server refuses it anyway if it is another man (`as`)
  return known ? Promise.race([asked, new Promise<string>((ok) => setTimeout(() => ok(known), 1500))]) : asked;
}
/** Home knows who he is (/api/me): this page may keep things for him from now on, and what waited for him goes. */
export async function settle(f: typeof fetch, who: string): Promise<void> {
  if (late || life === null || life !== marked()) await whoHere(f); // the first time on this phone, or since a log-out: named again in answer to a request made now
  else await onlyFor(who, life);
  if (local(() => localStorage.getItem(LATER), null)) await sendLater(f);
}
/** the men he blocked or muted, as the server last gave them */
export const keepMen = async (who: string, list: Men['list'], handles: string[], at: string | null): Promise<void> => {
  await onlyFor(who, at);
  await change(() => put((v) => v.kind === 'men' && v.list === list, { kind: 'men', who, at: Date.now(), list, handles }));
};
/** a man whose block or mute still waits is not on it, whatever the server's list says */
const unblocked = async (who: string, list: Posts['list']) => { const gone = new Set((await safeRows(who)).flatMap((r) => ('on' in r.value && r.value.on ? [low(r.value.handle)] : []))); return list.filter((p) => !gone.has(low(p.handle))); };
export const keepPosts = (who: string, all: Posts['list'], hidden: (room: string) => boolean): Promise<void> => change(async () => put((v) => v.kind === 'posts', { kind: 'posts', who, at: Date.now(), list: (await unblocked(who, all)).filter((p) => !hidden(p.roomId)) }));
type Home = { state: { posts: { real?: boolean; kept?: boolean }[]; x_feed?: string } };
/** no answer: those posts go on Home, unless it has real ones or an answer came meanwhile */
export async function showPosts(home: Home, show: (home: Home, list: Posts['list'], who: string, next: null, older: boolean, at: number) => void): Promise<void> {
  const who = (await onPhone())?.who, kept = (await rows()).map((r) => r.value).find((v): v is Posts => v.kind === 'posts' && v.who === who);
  if (kept?.list.length && home.state.x_feed === 'failed' && !home.state.posts.some((p) => p.real && !p.kept)) show(home, kept.list, kept.who, null, false, kept.at);
}
/** … with what still waits on this phone. `at` 0: this phone never saw the list. */
export async function men(list: Men['list']): Promise<{ who: string; at: number; handles: string[]; waits: Map<string, boolean> } | null> {
  const who = (await onPhone())?.who;
  if (!who) return null;
  const seen = (await rows()).map((r) => r.value).find((v): v is Men => v.kind === 'men' && v.list === list && v.who === who);
  const waits = new Map((await safeRows(who)).flatMap((r) => (r.value.kind === list ? [[low(r.value.handle), r.value.on] as const] : [])));
  const named = (await safeRows(who)).flatMap((r) => (r.value.kind === list && r.value.on ? [r.value.handle] : []));
  return { who, at: seen?.at ?? 0, waits, handles: [...named.filter((h) => !seen?.handles.some((x) => low(x) === low(h))), ...(seen?.handles ?? [])] };
}

/** a clear "no" about the thing itself. Any other answer (busy, a fault, a limit) leaves it waiting. */
const FINAL = new Set(['unavailable', 'blocked', 'book_first', 'not_walking', 'pro_gone', 'no_stickers', 'not_found', 'too_long', 'empty', 'bad_request', 'bad_ref']);
const STOP = new Set(['offline', 'signed_out', 'other_man']);
const once = (f: typeof fetch, w: Waiting) => w.kind === 'send' ? sendMessage(f, w.thread, w.body, w.ref, w.who, w.card)
  : w.kind === 'delete' ? deleteMessage(f, w.thread, w.message, w.who) : setReceipts(f, w.on, w.who);
const FIRST = { receipts: 0, delete: 1, send: 2 }; // what he reads next must follow his switch; a delete must not wait behind a message

const unsaid = new Set<number>(); // refused, but this phone could not write that down: not asked again on this page
const NEUTRAL = 'Open it to see the newest message'; // after a delete the kept inbox must not still show the words

/** Send what waits. One that can't go now holds back only its own kind in its own conversation, so the order there is kept. */
export const sendWaiting = (f: typeof fetch, who: string, only?: 'receipts'): Promise<Went> => sending(async () => {
  const went: Went = { sent: [], deleted: 0, refused: 0, left: 0, why: '', done: [] }, held = new Set<string>();
  const tried = new Set<number>();
  for (const { id } of (await waitingFor(who)).filter((w) => !w.no && (!only || w.kind === only)).sort((a, b) => FIRST[a.kind] - FIRST[b.kind])) {
    if (!only) { const why = await safeRun(f, who, tried); if (STOP.has(why)) { went.why = why; break; } } // a block, mute or report goes before any message, also one he makes now
    const w = (await waitingFor(who)).find((x) => x.id === id); // read again: taken back, changed or wiped since is not sent
    const line = w && (w.kind === 'receipts' ? w.kind : w.kind + w.thread);
    if (!w || w.no || !line || unsaid.has(id) || held.has(line) || held.has(w.kind)) continue;
    if (w.kind === 'send' && (await safeRows(who)).some(({ value: b }) => b.kind === 'block' && b.on && low(b.handle) === low(w.handle))) { // the server does not know of the block yet
      await change(() => store.update(id, (v) => ({ ...v, no: 'blocked' }))); went.refused++; continue;
    }
    const r = await once(f, w);
    if (r.ok || (w.kind === 'delete' && r.reason === 'message_gone')) {
      went.done.push(id);
      await change(() => store.remove(id));
      if (w.kind === 'send') went.sent.push(w);
      else if (w.kind === 'delete') { went.deleted++; await inbox((all) => all.map((t) => (t.id === w.thread ? { ...t, last: NEUTRAL } : t))).catch(() => {}); }
      else { setOff(false); await know(who, w.on).catch(() => {}); }
      continue;
    }
    went.why = r.reason;
    if (r.reason === 'signed_out') await onlyFor(null).catch(() => {}); else if (r.reason === 'other_man') await drop(who);
    if (STOP.has(r.reason)) break;
    if (FINAL.has(r.reason)) { if (await change(() => store.update(id, (v) => ({ ...v, no: r.reason }))).then(() => true, () => false)) went.refused++; else unsaid.add(id); }
    else held.add(r.reason === 'this_hour' ? w.kind : line);
  }
  if (!only && !STOP.has(went.why)) { const why = await safeRun(f, who, tried); if (STOP.has(why)) went.why = why; } // with no message waiting too
  went.left = (await waitingFor(who).catch(() => [])).filter((w) => !w.no).length;
  return went;
});
const inbox = (to: (all: Row[]) => Row[]) => change(async () => { for (const r of await rows()) if (r.value.kind === 'seen') await store.update(r.id, (v) => ({ ...v, threads: to((v as Seen).threads) })); });

/** `done`: it went, in this run. `waits`: kept, goes later. `refused`: a clear no. `unkept`: nobody can say, or this phone can't keep it. */
export type Done = { state: 'done' | 'waits' | 'refused' | 'unkept'; reason: string; went?: Went };
/** One change he just made: kept, then sent in its turn. Refused, signed out or unknown: it is out of the line, and his words stay where he wrote them. */
export async function act(f: typeof fetch, w: Waiting): Promise<Done> {
  if (w.kind === 'receipts') setOff(!w.on);
  let id: number | undefined;
  try { await mayKeep(w.who); await change(() => put((v) => same(v, w), w)); id = (await waitingFor(w.who)).find((x) => same(x, w))?.id; } catch {
    if (w.kind === 'receipts') setOff(false);
    const r = await once(f, w);
    return { state: r.ok ? 'done' : FINAL.has(r.reason) || r.reason === 'signed_out' || r.reason === 'other_man' ? 'refused' : 'unkept', reason: r.ok ? '' : r.reason };
  }
  try {
    const went = await sendWaiting(f, w.who), now = (await waitingFor(w.who)).find((x) => same(x, w));
    if (id !== undefined && went.done.includes(id)) return { state: 'done', reason: '', went };
    if (went.why === 'other_man' || !now) return { state: went.why === 'other_man' ? 'refused' : 'unkept', reason: went.why || 'gone', went };
    if (!now.no && went.why !== 'signed_out') return { state: 'waits', reason: went.why, went };
    await change(() => store.remove(now.id));
    if (w.kind === 'receipts') setOff(false);
    return { state: 'refused', reason: now.no ?? went.why, went };
  } catch { return { state: 'waits', reason: '' }; } // it was kept; the store stopped answering since
}

/** Before a newest page is read (reading marks it Read). `held`: his "receipts off" is still not saved. */
export async function mayRead(f: typeof fetch): Promise<'yes' | 'held' | 'signed_out'> {
  if (!offWaits()) return 'yes';
  const off = async () => (await rows()).map((r) => r.value).find((v) => v.kind === 'receipts' && !v.on && !v.no);
  try {
    const v = await off();
    if (!v) { setOff(false); return 'yes'; }
    const w = await sendWaiting(f, v.who, 'receipts');
    if (w.why === 'signed_out') return 'signed_out';
    return (await off()) ? 'held' : 'yes';
  } catch { return 'held'; } // it can't be looked up: closed is the safe side, and the read receipts page still works
}

/** Taken back before it went. false: it had gone already. */
export const takeBack = (id: number): Promise<boolean> => sending(() => change(async () => {
  if (!(await rows()).some((r) => r.id === id)) return false;
  await store.remove(id);
  return true;
}));

/** MS-25. What still waits in it is stopped first, also in a run already on its way, so nothing he wrote brings the conversation back. */
export async function leave(f: typeof fetch, thread: string): Promise<Awaited<ReturnType<typeof removeThread>>> {
  const its = (r: { value: Any }) => r.value.kind === 'send' && r.value.thread === thread;
  const stopped: number[] = [];
  await change(async () => { for (const r of (await rows()).filter(its)) if (waits(r.value) && !r.value.no) { await store.update(r.id, (v) => ({ ...v, no: 'removed' })); stopped.push(r.id); } }).catch(() => {});
  return sending(async () => {
    const r = await removeThread(f, thread);
    if (r.ok) { await change(async () => { for (const x of (await rows()).filter(its)) await store.remove(x.id); }).catch(() => {}); await inbox((all) => all.filter((t) => t.id !== thread)).catch(() => {}); }
    // a clear no: they wait again. No answer: they stay stopped, because it may be removed; he can take them back.
    else if (r.reason !== 'offline') await change(async () => { for (const id of stopped) await store.update(id, ({ no: _no, ...v }) => v); }).catch(() => {});
    return r;
  });
}

const n = (k: number, one: string, many: string) => (k === 1 ? one : `${k} ${many}`);
/** said after a run, true in every mix */
export const tell = (w: Went): string => [
  w.sent.length ? n(w.sent.length, 'Your waiting message is sent.', 'waiting messages are sent.') : '',
  w.deleted ? 'What you deleted is gone for both of you.' : '',
  w.refused ? n(w.refused, "One could not go. It says why beside it.", "could not go. It says why beside them.") : '',
  w.left && (w.sent.length || w.deleted || w.refused) ? n(w.left, '1 is still waiting.', 'are still waiting.') : ''
].filter(Boolean).join(' ');
