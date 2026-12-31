import type { Page } from '@playwright/test';

/** F330: the phone's expert view opens only for a verified professional. For tests of its look: the server's three answers, made up. */
export async function asVerifiedPro(page: Page) {
  const say = (path: string, body: object) => page.route('**' + path, (r) => r.fulfill({ json: { ok: true, ...body } }));
  await say('/api/me', { signedIn: true, handle: 'Made_Up_Pro', role: 'expert', consents: {}, rooms: [] });
  await say('/api/expert/status', { status: 'verified', hasProfile: true, submittedAt: '2026-12-01T08:00:00.000Z', attached: ['certificate', 'id_document', 'proof_of_practice'] });
  await say('/api/expert/oncall', { onCall: { active: true } });
}
