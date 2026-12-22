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
import { inTurn, privateStore } from './private-store.js';
import { deleteMessage, removeThread, sendMessage, setReceipts, type Row } from './talk-client';

type Seen = { kind: 'seen'; who: string; at: number; threads: Row[]; unlocked: boolean };
type Known = { kind: 'known'; who: string; at: number; on: boolean };
type Out = { kind: 'out'; who: string };
export type Waiting = { kind: 'send'; who: string; thread: string; handle: string; at: number; ref: string; body: string; no?: string }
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
type Any = Seen | Known | Out | Waiting;
const rows = () => guard(async () => (await store.list()).records as unknown as { id: number; value: Any }[]);
const change = <T>(job: () => Promise<T>): Promise<T> => inTurn('mcsa-messages', () => guard(job));
const sending = <T>(job: () => Promise<T>): Promise<T> => inTurn('mcsa-messages-send', job);
const waits = (v: Any): v is Waiting => v.kind === 'send' || v.kind === 'delete' || v.kind === 'receipts';
/** the same thing asked for: one message, one delete, or his one switch */
const same = (a: Any, b: Waiting): boolean => a.who === b.who && ((a.kind === 'send' && b.kind === 'send' && a.ref === b.ref)
  || (a.kind === 'delete' && b.kind === 'delete' && a.message === b.message) || (a.kind === 'receipts' && b.kind === 'receipts'));
const MARK = 'mcsa.journal.mark.v1', OFF = 'mcsa.messages.off.v1';
const local = <T>(job: () => T, blocked: T): T => { try { return job(); } catch { return blocked; } };
const marked = () => local(() => localStorage.getItem(MARK), null);
/** taken before a request goes; its answer may be kept only if nobody logged out in between */
export const mark = (): string | null => local(() => { if (!marked()) localStorage.setItem(MARK, crypto.randomUUID()); return marked(); }, null);
let life = marked(); // the signed-in life this page may write in; a real answer from the server renews it (onlyFor)
/** a "receipts off" waits: no name and no words, only that. It is read before any conversation, so a slow store can't hide it. */
const offWaits = () => local(() => localStorage.getItem(OFF) !== null, true);
const setOff = (on: boolean) => local(() => { if (on) localStorage.setItem(OFF, '1'); else localStorage.removeItem(OFF); }, undefined);
const add = async (value: Any) => {
  if (marked() !== life) throw new Error('logged out');
  await store.add(value);
  if (marked() !== life) { await store.wipe(); throw new Error('logged out'); } // it happened while this was written
};
const put = async (is: (v: Any) => boolean, value: Any) => { const old = (await rows()).filter((r) => is(r.value)); await add(value); for (const r of old) await store.remove(r.id); };

/** The server has said who is signed in on this phone (null: nobody). Another man's records go; with nobody, his stay sealed and unshown. */
export const onlyFor = (who: string | null, at?: string | null): Promise<void> => change(async () => {
  if (at !== undefined && who !== null && at === marked()) life = at;
  const there = await indexedDB.databases?.().catch(() => null);
  if (there && !there.some((d) => d.name === 'mcsa-messages')) return; // nothing kept on this phone: don't make the store just to look
  const all = await rows();
  if (who === null) { if (all.length && !all.some((r) => r.value.kind === 'out')) await add({ kind: 'out', who: '' }); return; }
  for (const r of all) if (r.value.kind === 'out' || r.value.who !== who) { await store.remove(r.id); if (r.value.kind === 'receipts') setOff(false); }
});
/** the server says it is another man's session: everything of this one goes */
const drop = (who: string) => change(async () => { for (const r of await rows()) if (r.value.who === who) await store.remove(r.id); setOff(false); });
export const keepInbox = async (who: string, threads: Row[], unlocked: boolean, at: string | null): Promise<void> => {
  await onlyFor(who, at);
  await change(() => put((v) => v.kind === 'seen', { kind: 'seen', who, at: Date.now(), threads, unlocked }));
};
const know = (who: string, on: boolean) => change(() => put((v) => v.kind === 'known', { kind: 'known', who, at: Date.now(), on }));
export const keepSwitch = async (who: string, on: boolean, at: string | null): Promise<void> => { await onlyFor(who, at); await know(who, on); };

const mine = (all: { id: number; value: Any }[], who: string): Kept[] =>
  all.flatMap((r) => (waits(r.value) && r.value.who === who ? [{ ...r.value, id: r.id }] : [])).sort((a, b) => a.id - b.id); // the order he did them in, whatever the phone's clock says
export const waitingFor = async (who: string): Promise<Kept[]> => mine(await rows(), who);
/** What this phone has without asking the server. null: nothing, or the last real answer was "signed out". */
export async function onPhone(): Promise<OnPhone | null> {
  const all = await rows(), who = all.find((r) => r.value.who)?.value.who;
  if (!who || all.some((r) => r.value.kind === 'out')) return null;
  const seen = all.map((r) => r.value).find((v): v is Seen => v.kind === 'seen' && v.who === who), known = all.map((r) => r.value).find((v): v is Known => v.kind === 'known' && v.who === who);
  return { who, at: seen?.at ?? 0, threads: seen?.threads ?? [], unlocked: seen?.unlocked ?? false, on: known?.on ?? null, waiting: mine(all, who) };
}

/** a clear "no" about the thing itself. Any other answer (busy, a fault, a limit) leaves it waiting. */
const FINAL = new Set(['unavailable', 'blocked', 'book_first', 'not_found', 'too_long', 'empty', 'bad_request', 'bad_ref']);
const STOP = new Set(['offline', 'signed_out', 'other_man']);
const once = (f: typeof fetch, w: Waiting) => w.kind === 'send' ? sendMessage(f, w.thread, w.body, w.ref, w.who)
  : w.kind === 'delete' ? deleteMessage(f, w.thread, w.message, w.who) : setReceipts(f, w.on, w.who);
const FIRST = { receipts: 0, delete: 1, send: 2 }; // what he reads next must follow his switch; a delete must not wait behind a message

const unsaid = new Set<number>(); // refused, but this phone could not write that down: not asked again on this page
const NEUTRAL = 'Open it to see the newest message'; // after a delete the kept inbox must not still show the words

/** Send what waits. One that can't go now holds back only its own kind in its own conversation, so the order there is kept. */
export const sendWaiting = (f: typeof fetch, who: string, only?: 'receipts'): Promise<Went> => sending(async () => {
  const went: Went = { sent: [], deleted: 0, refused: 0, left: 0, why: '', done: [] }, held = new Set<string>();
  for (const { id } of (await waitingFor(who)).filter((w) => !w.no && (!only || w.kind === only)).sort((a, b) => FIRST[a.kind] - FIRST[b.kind])) {
    const w = (await waitingFor(who)).find((x) => x.id === id); // read again: taken back, changed or wiped since is not sent
    const line = w && (w.kind === 'receipts' ? w.kind : w.kind + w.thread);
    if (!w || w.no || !line || unsaid.has(id) || held.has(line) || held.has(w.kind)) continue;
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
  went.left = (await waitingFor(who)).filter((w) => !w.no).length;
  return went;
});
const inbox = (to: (all: Row[]) => Row[]) => change(async () => { for (const r of await rows()) if (r.value.kind === 'seen') await store.update(r.id, (v) => ({ ...v, threads: to((v as Seen).threads) })); });

/** `done`: it went, in this run. `waits`: kept, goes later. `refused`: a clear no. `unkept`: nobody can say, or this phone can't keep it. */
export type Done = { state: 'done' | 'waits' | 'refused' | 'unkept'; reason: string; went?: Went };
/** One change he just made: kept, then sent in its turn. Refused, signed out or unknown: it is out of the line, and his words stay where he wrote them. */
export async function act(f: typeof fetch, w: Waiting): Promise<Done> {
  if (w.kind === 'receipts') setOff(!w.on);
  let id: number | undefined;
  try { await change(() => put((v) => same(v, w), w)); id = (await waitingFor(w.who)).find((x) => same(x, w))?.id; } catch {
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
