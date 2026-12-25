import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { lessonProgress, saveLessonProgress } from '$lib/server/learn';
import { earn } from '$lib/server/man-power';
import cfg from '../../../../../config/man-power.v0.json';
import { limited } from '$lib/server/ratelimit';

/** L1/L2 — how far he got per track (GET) and a step completed (POST). His own only. */
const Body = z.object({ trackId: z.string().min(1).max(24), done: z.number().int().min(0).max(50) });

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, progress: await lessonProgress(locals.session.accountId) });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`learn:${locals.session.accountId}`, 120, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const moved = await saveLessonProgress(locals.session.accountId, parsed.data.trackId, parsed.data.done);
  // Man Power is for a finished track, not for each step of it
  const finished = moved && parsed.data.done === (cfg.learnTracks as Record<string, number>)[parsed.data.trackId];
  return json({ ok: true, manPower: finished ? await earn(locals.session.accountId, 'learned') : null });
};
