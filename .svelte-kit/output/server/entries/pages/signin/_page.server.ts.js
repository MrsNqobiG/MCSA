import { i as storeConfigured } from "../../../chunks/audit.js";
import { n as signIn } from "../../../chunks/auth.js";
import { fail, redirect } from "@sveltejs/kit";
//#region src/routes/signin/+page.server.ts
/**
* Minimal sign-in (Gate 0.4; full sign-up/recovery UI lands in M2).
* Rate limiting on auth is basic here (per-process): a real limiter is an M2 item
* in the ledger. The crisis path never needs this route.
*/
var attempts = /* @__PURE__ */ new Map();
var actions = { default: async ({ request, cookies }) => {
	if (!storeConfigured("operational")) return fail(503, { message: "Accounts are unavailable right now. The help button still works." });
	const form = await request.formData();
	const handle = String(form.get("handle") ?? "").slice(0, 64);
	const passphrase = String(form.get("passphrase") ?? "");
	const key = handle.toLowerCase();
	const a = attempts.get(key);
	if (a && a.n >= 5 && Date.now() < a.until) return fail(429, { message: "Too many attempts. Wait a few minutes and try again." });
	const sessionId = await signIn(handle, passphrase);
	if (!sessionId) {
		const n = (a?.n ?? 0) + 1;
		attempts.set(key, {
			n,
			until: Date.now() + Math.min(2 ** n, 900) * 1e3
		});
		return fail(400, { message: "That handle and passphrase do not match." });
	}
	attempts.delete(key);
	cookies.set("mcsa_session", sessionId, {
		path: "/",
		httpOnly: true,
		secure: true,
		sameSite: "lax",
		maxAge: 43200
	});
	throw redirect(303, "/expert");
} };
//#endregion
export { actions };
