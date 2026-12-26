import { redirect } from '@sveltejs/kit';
import { z } from 'zod';
import { mine, type Listing, type Partner } from './partners';

/** F268: who is at a partner's own page. Signed out: he signs in first and comes back. */
export function signedIn(locals: App.Locals, at: string): string { if (!locals.session) throw redirect(303, `/signin?next=${encodeURIComponent(at)}`); return locals.session.accountId; }
/** 'down': the server gave no answer. null: this account is no partner. */
export const partnerHere = async (id: string): Promise<Partner | null | 'down'> => { try { return await mine(id); } catch { return 'down'; } };
const text = z.string().max(5000).catch(''); // the real limits are in partners.ts, so his words come back to him
export const Fields = z.object({ version: z.coerce.number().int().catch(-1), name: text, kind: text, offer: text, cost: text, province: text, body: text, languages: z.array(z.string().max(40)).max(20) });
export const fields = (f: FormData) => ({ ...Object.fromEntries(f), languages: f.getAll('language') });
export function listingFrom(f: FormData): { version: number; l: Listing } { const { version, ...l } = Fields.parse(fields(f)); return { version, l }; }
