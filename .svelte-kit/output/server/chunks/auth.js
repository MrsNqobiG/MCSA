import { i as storeConfigured, r as getPool, t as auditEvent } from "./audit.js";
import { randomBytes } from "node:crypto";
import argon2 from "argon2";
//#region src/lib/server/auth.ts
/**
* Minimal pseudonymous auth (Gate 0.4). Sessions: opaque CSPRNG id in an httpOnly
* cookie, backed by operational.sessions, rotated on sign-in and privilege change.
* Sign-up UI lands in M2 — M1 needs sign-in + server-side role checks so the expert
* claim surface is actually authorised (UI hiding is never access control).
*/
var SESSION_TTL_MS = 432e5;
async function signIn(handle, passphrase) {
	const op = getPool("operational");
	const { rows } = await op.query("SELECT id, handle, pass_hash, role FROM operational.accounts WHERE lower(handle) = lower($1)", [handle]);
	if (!rows.length) {
		await argon2.hash(passphrase);
		return null;
	}
	const acc = rows[0];
	if (!await argon2.verify(acc.pass_hash, passphrase)) {
		await auditEvent(acc.id, "auth.failed", {});
		return null;
	}
	const id = randomBytes(32).toString("base64url");
	await op.query("INSERT INTO operational.sessions (id, account_id, expires_at) VALUES ($1, $2, $3)", [
		id,
		acc.id,
		new Date(Date.now() + SESSION_TTL_MS)
	]);
	await auditEvent(acc.id, "auth.signin", {});
	return id;
}
async function getSession(sessionId) {
	if (!sessionId || !storeConfigured("operational")) return null;
	const { rows } = await getPool("operational").query(`SELECT s.id, a.id AS account_id, a.handle, a.role
       FROM operational.sessions s JOIN operational.accounts a ON a.id = s.account_id
      WHERE s.id = $1 AND s.expires_at > now()`, [sessionId]);
	if (!rows.length) return null;
	const r = rows[0];
	return {
		id: r.id,
		accountId: r.account_id,
		handle: r.handle,
		role: r.role
	};
}
//#endregion
export { signIn as n, getSession as t };
