import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { saveAvatarRecipe } from '$lib/server/identity';

// Enumerated choices only (category index -> option index): validated, bounded, no free text,
// no image upload — Data-Lifecycle type 2.
const Body = z.object({ recipe: z.record(z.string().regex(/^[0-6]$/), z.number().int().min(0).max(40)) });

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  await saveAvatarRecipe(locals.session.accountId, parsed.data.recipe);
  return json({ ok: true });
};
