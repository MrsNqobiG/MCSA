import type { PageServerLoad } from './$types';
import { consentReceiptsFor } from '$lib/server/receipts';

/**
 * GH1 — N34 / ST-19 "My consent receipts" (idea from Gemini, rebuilt on operational.consent_records). Signed-in only,
 * his own records only: the session decides whose list, and nothing in the address can name another man. The only
 * thing the address may carry is the opaque page cursor; a bad one is an honest error state, never "from the start".
 * Never cached on the phone or in between.
 */
const FMT = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', dateStyle: 'medium', timeStyle: 'short' });

export const load: PageServerLoad = async ({ locals, setHeaders, url }) => {
  setHeaders({ 'cache-control': 'no-store' });
  if (!locals.session) return { signedIn: false as const, items: [], next: null, badCursor: false, paged: false };
  const before = url.searchParams.get('before') ?? undefined;
  try {
    const page = await consentReceiptsFor(locals.session.accountId, { before });
    return { signedIn: true as const, items: page.items.map((r) => ({ ...r, when: FMT.format(new Date(r.at)) })), next: page.next, badCursor: false, paged: before !== undefined };
  } catch {
    if (before !== undefined) return { signedIn: true as const, items: [], next: null, badCursor: true, paged: true };
    throw new Error('receipts unavailable');
  }
};
