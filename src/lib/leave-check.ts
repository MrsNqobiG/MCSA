import { forgetMan } from './private-store.js';
export { default as LeavePanel } from './LeavePanel.svelte';

/**
 * F36 (ST-23): he pressed "Delete everything" and the reply never came. The phone made a one-time code first and sent it along; the
 * server keeps its hash only while a deletion made with it is planned, so asking about the code gives a sure answer without a session.
 * Being signed out proves nothing by itself (a session also ends after some hours), and this phone is never cleared on a guess.
 */
const FLAG = 'mcsa.leaving.v1';
let now = '';
const kept = () => { try { return localStorage.getItem(FLAG) ?? now; } catch { return now; } };
const keep = (words: string) => { now = words; try { if (words) localStorage.setItem(FLAG, words); else localStorage.removeItem(FLAG); } catch { /* storage is blocked: the check still works while the page is open */ } };

export type Panel = null | 'confirm' | 'checking' | 'done' | 'signin' | 'logout';
type Me = { signedIn?: unknown; handle?: unknown } | null;
type Api = (path: string, body?: unknown) => Promise<Record<string, unknown>>;
/** 'gone': clear the phone and say so. 'not': we have no request from him. 'signin': no proof, so he signs in and sees what is planned.
 *  'unknown': no clear answer yet. 'other': he is back and signed in, or another man is; nothing to say here */
type Is = 'gone' | 'not' | 'signin' | 'unknown' | 'other' | keyof typeof REFUSED;
/** F45: the server wants to know it is him before it plans anything. ⟦COPY-UNREVIEWED⟧ */
const REFUSED = {
  passphrase_needed: 'Type your passphrase first. Nothing is deleted.',
  passphrase_wrong: 'That passphrase is not right. Nothing is deleted. Try again.',
  rate_limited: 'Too many tries. Nothing is deleted. Wait 15 minutes, then try again.'
};
const refused = (r: unknown): r is keyof typeof REFUSED => typeof r === 'string' && Object.hasOwn(REFUSED, r);

/** `me`: the app has just opened and has the server's answer already */
async function look(api: Api, me?: Me): Promise<Is> {
  const flag = kept(), [ref, handle] = flag.split(' ');
  const end = (is: Is) => { if (kept() === flag) keep(''); return is; }; // never a newer code
  try {
    if (!ref) return 'signin';
    const answer = me ?? ((await api('/api/me')) as Me);
    if (typeof answer?.signedIn !== 'boolean') return 'unknown';
    const { known } = await api('/api/goodbye', { ticket: ref, look: true });
    if (typeof known !== 'boolean') return 'unknown';
    if (!answer.signedIn) {
      if (!known) return end('signin');
      return (await forgetMan(handle)) ? 'gone' : end('other'); // another man was here after him: only the first one's things go
    }
    // the code stays until the phone is really cleared, which takes it too
    if (handle !== String(answer.handle ?? '').toLowerCase()) { if (known) await forgetMan(handle); return end('other'); }
    if (known) return end('other');
    return me ? end('not') : 'not'; // his first request can still be on its way: the code stays for as long as this page is open
  } catch { return 'unknown'; }
}

/** ask the server to delete; when no clear reply comes, `checking` shows that we are finding out */
async function leave(api: Api, handle: string, checking: () => void, passphrase?: string): Promise<Is> {
  const his = handle.toLowerCase(), [old, whose] = kept().split(' ');
  const ref = whose === his ? old : btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g, '-').replace(/\//g, '_');
  keep(`${ref} ${his}`);
  const r = await api('/api/me/delete', { confirm: 'DELETE', ref, as: his, passphrase }).catch(() => null);
  if (r?.ok) return 'gone';
  if (r?.reason === 'other_man') { keep(''); return 'other'; } // another man signed in here in another tab: never his account
  if (refused(r?.reason)) { if (ref !== old) keep(''); return r.reason; } // nothing was asked for; an earlier press may still have got through, so its code stays
  checking(); // no reply, a fault on our side, or signed out already (a first press may have worked): look
  return look(api);
}

/**
 * `handle`: he pressed Delete just now (null: only find out). Gives the panel to show (null: none) and the line on it.
 * `at` is read after the answer came: he may have closed the panel or opened Help meanwhile, and nothing ever covers the numbers.
 */
export async function run(api: Api, handle: string | null, me: Me | undefined, at: () => [Panel, string], checking: () => void, wipe: () => Promise<unknown>, passphrase?: string): Promise<[Panel, string]> {
  const opening = !at()[0]; // nothing was open: the app has just started and looks by itself
  const is = handle === null ? await look(api, me) : await leave(api, handle, checking, passphrase);
  if (is === 'gone') await wipe().catch(() => {});
  const [del, screen] = at();
  if (screen === 'crisis' || screen === 'help') return [null, ''];
  if (is === 'gone') return ['done', ''];
  if (refused(is)) return del ? ['confirm', REFUSED[is]] : [null, '']; // he closed it meanwhile
  if (is === 'unknown') return (del ? del === 'checking' : opening) ? ['checking', ''] : [del, '']; // G100: he closed it: it never comes back over what he does now
  if (is === 'signin') return ['signin', ''];
  if (is === 'not' && del) return ['confirm', 'We have no request from you, so nothing is deleted yet. Try again.']; // ⟦COPY-UNREVIEWED⟧
  return [null, ''];
}
