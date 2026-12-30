import { z } from 'zod';
import type { PageServerLoad } from './$types';
import { requireStaff } from '$lib/server/authz';
import { chainNow } from '$lib/server/chain-check';
import { LOG_ROLES, LOG_TYPES, readLog } from '$lib/server/log-viewer';

// plain page: the app's own code is not loaded here
export const csr = false;
const Find = z.object({ type: z.string().max(60).refine((t) => LOG_TYPES.some(([k]) => k === t)).nullable().catch(null), role: z.enum(Object.keys(LOG_ROLES) as [keyof typeof LOG_ROLES]).nullable().catch(null), day: z.iso.date().nullable().catch(null), before: z.string().regex(/^\d{1,18}$/).nullable().catch(null) });

/** AD-07 (F177). Admins only; the reason is written down before anything is read. */
export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
  setHeaders({ 'cache-control': 'no-store' });
  const me = requireStaff(locals, ['admin'], 'admin role'), q = url.searchParams, why = (q.get('why') ?? '').trim().slice(0, 200);
  const find = Find.parse({ type: q.get('type'), role: q.get('role'), day: q.get('day'), before: q.get('before') }), base = { types: LOG_TYPES, roles: Object.entries(LOG_ROLES), find, why, older: null as string | null, chain: await chainNow().catch(() => null) };
  if (!why) return { ...base, state: 'ask' as const, rows: [] };
  try { const r = await readLog(me, find, why); return { ...base, state: 'ok' as const, rows: r.rows, older: r.older }; } catch { return { ...base, state: 'down' as const, rows: [] }; }
};
