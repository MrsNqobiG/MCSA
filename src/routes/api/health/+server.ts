import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { storeConfigured } from '$lib/server/db';

/** Which stores are configured — booleans only, no detail. Used by tests and uptime checks. */
export const GET: RequestHandler = () =>
  json({ ok: true, accounts: storeConfigured('operational'), clinical: storeConfigured('clinical') });
