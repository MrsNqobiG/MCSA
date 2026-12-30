import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { pagesOf } from '$lib/server/http';
import { limited } from '$lib/server/ratelimit';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { crewByCode, CREWS_PAGE, openCrews } from '$lib/server/crews';

/** MJ-18 — crews he can join now, or the one a code opens. `?pages=n`: that many pages of them (F489). Never a count, never who shared a code. */
export const GET: RequestHandler = async ({ locals, url }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  const code = url.searchParams.get('code');
  if (code === null && await limited(`crew-list:${me.id}`, 60, 60 * 60 * 1000)) return no('rate_limited');
  if (code === null) {
    const most = CREWS_PAGE * pagesOf(url), crews = await openCrews(me.id, most + 1);
    return json({ ok: true, crews: crews.slice(0, most), more: crews.length > most }, { headers: { 'cache-control': 'no-store' } });
  }
  if (await limited(`crew-code:${me.id}`, 20, 60 * 60 * 1000)) return no('rate_limited');
  const b = z.string().min(1).max(24).safeParse(code);
  const crew = b.success ? await crewByCode(me.id, b.data) : null;
  return crew ? json({ ok: true, crew }, { headers: { 'cache-control': 'no-store' } }) : no('not_open');
};
