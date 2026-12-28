import { expect, type Page } from '@playwright/test';
import { createECDH, randomBytes } from 'node:crypto';
import pg from 'pg';

/** F392: a made-up phone and man, shared by my-reminders.spec.ts and staff-alert-worker.spec.ts. */
export const sub = () => { const e = createECDH('prime256v1'); e.generateKeys(); return { endpoint: `https://fcm.googleapis.com/fcm/send/${randomBytes(12).toString('hex')}`, keys: { p256dh: e.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') } }; };
export const join = async (page: Page, baseURL: string) => { const handle = 'pr_' + randomBytes(5).toString('hex'); expect((await page.request.post('/api/auth/signup', { headers: { origin: baseURL }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).status()).toBe(200); return handle; };
export const rows = async (handle: string) => { const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { return (await db.query(`SELECT p.gone_at, r.at_minute, r.quiet_from, r.quiet_to FROM operational.my_reminder_phones p JOIN operational.my_reminders r USING (account_id) JOIN operational.accounts a ON a.id = p.account_id WHERE a.handle = $1`, [handle])).rows; } finally { await db.end(); } };
