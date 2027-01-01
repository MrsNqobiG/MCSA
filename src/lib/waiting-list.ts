import { keptByPath, keptHelpAges, signedInHint } from './offline-queue.js';
import { saidNo } from './said-no.js';
import { onPhone, rows, sendWaiting } from './message-store';
import { sendAll } from './post-store';

/** F43 (N79): everything on this phone that MCSA does not have yet, in the order it goes. What it is and when; never his words. ⟦COPY-UNREVIEWED⟧ */
export type Item = { key: string; what: string; at: number; no: boolean; href: string; open: string; help?: true; held?: true };
export type Waits = { items: Item[]; who: string; part: boolean };
const HOME = '/?screen=home', KIND = { dm: 'a message', post: 'a post', member: 'a man', shoutout: 'a shoutout' };
const many = (k: number, one: string, more: string) => (k === 1 ? one : `${k} ${more}`);

const soon = <T>(job: Promise<T>): Promise<T | null> => Promise.race([job.catch(() => null), new Promise<null>((ok) => setTimeout(ok, 3000, null))]);
/** Is one of the kept requests for a person still to go? Not one he said "No, delete it" to: that one is only waiting to be deleted. Can't be read: it counts as still to go. */
export const helpToGo = async () => (await helpRefs())?.some((ref) => !saidNo(ref)) ?? true;
/** the references of the requests for a person that are on this phone; null: can't be read */
export const helpRefs = async () => (await soon(keptHelpAges()))?.map((k) => k.ref) ?? null;
/** `part`: one of the two stores gave no answer, so nobody may say that nothing (else) waits. With nobody known here it lists nothing. */
export async function look(): Promise<Waits> {
  const [kinds, here, hint, toGo] = await Promise.all([soon(keptByPath()), soon(Promise.all([rows(), onPhone()])), soon(signedInHint()), helpToGo()]);
  const all = here?.[0] ?? [], who = here?.[1]?.who ?? '', items: Item[] = [], q = who || hint ? kinds ?? {} : {};
  const kept = (path: string, what: string, more?: object) => { if (q[path]) items.push({ key: path, what, at: 0, no: false, href: HOME, open: 'Open Home to send it', ...more }); };
  const n = (path: string) => q[path] ?? 0;
  if (toGo) kept('/api/crisis/tickets', 'Your request for a person', { help: true });
  else kept('/api/crisis/tickets', 'A request for a person that you said no to', { held: true, href: '', open: '' });
  kept('/api/consent', many(n('/api/consent'), 'A change to what you agreed to', 'changes to what you agreed to'));
  kept('/api/checkin', many(n('/api/checkin'), 'A check-in', 'check-ins'));
  kept('?', many(n('?'), 'Something this phone can no longer read', 'things this phone can no longer read'));
  const sorted = all.filter((r) => r.value.who === who).sort((a, b) => a.id - b.id), late: Item[] = [], posts: Item[] = [], words: Item[] = [];
  if (who) for (const { id, value: v } of sorted) {
    const put = (to: Item[], what: string, href: string, open: string) => to.push({ key: 'm' + id, what, at: 'at' in v ? v.at : 0, no: 'no' in v && !!v.no, href, open });
    if (v.kind === 'block') put(items, `${v.on ? 'Block' : 'Unblock'} ${v.handle}`, '/settings/blocked', 'See who you blocked');
    else if (v.kind === 'mute') put(items, `${v.on ? 'Mute' : 'Unmute'} ${v.handle}`, '/settings/messages', 'See who you muted');
    else if (v.kind === 'report') put(items, `Your report about ${KIND[v.about]}`, '', '');
    else if (v.kind === 'note') put(late, v.gone ? 'Taking back your note to the team' : 'Your note to the team', '/settings/contact', 'Read it or take it back');
    else if (v.kind === 'post') put(posts, v.gone ? 'Taking down your post' : 'Your post', HOME, 'Read it or take it back');
    else if (v.kind === 'receipts') put(words, `Read receipts ${v.on ? 'on' : 'off'}`, '/messages/receipts', 'See read receipts');
    else if (v.kind === 'delete') put(words, `Deleting a message to ${v.handle}`, `/messages/${v.thread}`, 'Open the conversation');
    else if (v.kind === 'send') put(words, `Your message to ${v.handle}`, `/messages/${v.thread}`, 'Read it or take it back');
  }
  return { items: [...items, ...late, ...posts, ...words], who, part: !kinds || !here };
}

/** He asks for it now. Home sends the first three kinds itself. `signed_out`: only signing in again can move them. */
export async function sendNow(f: typeof fetch, who: string): Promise<string> {
  await sendAll(f).catch(() => false);
  return (await sendWaiting(f, who)).why;
}
