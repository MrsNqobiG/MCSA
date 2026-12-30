import { redirect } from '@sveltejs/kit';

/**
 * BM-42 (F145) — the phone's service worker answers this address itself, so shared words never leave the phone. If a phone
 * has no worker yet, the request lands here: the body is never read, and the journal says the words did not arrive.
 */
const back = () => { throw redirect(303, '/journal?shared'); };
export const POST = back;
export const GET = back;
