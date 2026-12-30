import { describe, it, expect } from 'vitest';
import { load as admin } from '../../src/routes/admin/demos/[[page]]/+page.server';
import { load as moderate } from '../../src/routes/moderate/demo/[[page]]/+page.server';

/** G65: the admin and moderator demos are held by the server, list included (the professional one: expert-sessions.test.ts). */
const who = (role: string, mfaEnrolled = true) => ({ accountId: '00000000-0000-4000-8000-000000000001', handle: 'x', role, expertStatus: null, mfaEnrolled });
const status = async (load: unknown, session: unknown, page?: string) => {
  try { await (load as (e: unknown) => unknown)({ locals: { session }, params: { page }, setHeaders: () => {} }); return 200; } catch (e) { return (e as { status?: number }).status; }
};
describe('G65: who may open the staff demos', () => {
  for (const page of [undefined, 'number-recheck']) it(`admin demos, ${page ?? 'the list'}: an admin only`, async () => {
    for (const s of [null, who('member'), who('expert'), who('moderator')]) expect(await status(admin, s, page), s?.role ?? 'signed out').toBe(403);
    expect(await status(admin, who('admin'), page)).toBe(200);
    expect(await status(admin, who('admin', false), page), 'no second factor yet').toBe(303);
  });
  for (const page of [undefined, 'training']) it(`moderator demos, ${page ?? 'the list'}: a moderator or an admin`, async () => {
    for (const s of [null, who('member'), who('expert')]) expect(await status(moderate, s, page), s?.role ?? 'signed out').toBe(403);
    for (const r of ['moderator', 'admin']) expect(await status(moderate, who(r), page), r).toBe(200);
  });
});
