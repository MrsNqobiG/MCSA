import { r as sweepTimeouts } from "../chunks/triage.js";
import { a as env, i as storeConfigured, n as log } from "../chunks/audit.js";
import { t as getSession } from "../chunks/auth.js";
//#region src/hooks.server.ts
var initialised = false;
function initOnce() {
	if (initialised) return;
	env();
	if (storeConfigured("clinical")) setInterval(() => {
		sweepTimeouts().catch(() => log.error("sweep_failed", {}));
	}, 3e4);
	initialised = true;
}
/**
* Security headers on every response (CLAUDE.md §4). CSP script-src comes from
* svelte.config.js (nonce-based, no unsafe-inline). Permissions-Policy denies
* camera/mic/geolocation outright — the app never asks for them.
*/
var handle = async ({ event, resolve }) => {
	initOnce();
	try {
		event.locals.session = await getSession(event.cookies.get("mcsa_session"));
	} catch {
		event.locals.session = null;
	}
	const response = await resolve(event);
	response.headers.set("X-Content-Type-Options", "nosniff");
	response.headers.set("Referrer-Policy", "no-referrer");
	response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
	response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
	response.headers.set("X-Frame-Options", "DENY");
	return response;
};
//#endregion
export { handle };
