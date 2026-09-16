import { t as private_env } from "./shared-server.js";
import { z } from "zod";
import pg from "pg";
//#region src/lib/server/env.ts
/**
* Environment validation (CLAUDE.md §4: env vars only, validated at startup).
* AGE_POLICY is mandatory — the server refuses to serve anything without it
* (Gate 0.6). Validation is lazy-once so `vite build`'s analysis pass (which has
* no environment) can import server modules; the first real request validates.
*/
var EnvSchema = z.object({
	AGE_POLICY: z.enum(["18_PLUS", "INCLUDE_16_17"]),
	SESSION_SECRET: z.string().min(32),
	PG_URL_OPERATIONAL: z.string().url().optional(),
	PG_URL_CLINICAL: z.string().url().optional(),
	PG_URL_ANALYTICS: z.string().url().optional(),
	PG_URL_AUDIT: z.string().url().optional(),
	PG_URL_CHANNEL: z.string().url().optional(),
	CLINICAL_FIELD_KEY: z.string().regex(/^[0-9a-f]{64}$/i, "CLINICAL_FIELD_KEY must be 32 bytes hex (separate key management)").optional()
});
var cached = null;
function env() {
	if (cached) return cached;
	const parsed = EnvSchema.safeParse(private_env);
	if (!parsed.success) {
		const detail = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
		const missingAge = parsed.error.issues.some((i) => i.path[0] === "AGE_POLICY");
		throw new Error(missingAge ? `REFUSING TO START: AGE_POLICY is not set (18_PLUS | INCLUDE_16_17). Gate 0.6 recorded 18_PLUS. Also: ${detail}` : `REFUSING TO START: invalid environment — ${detail}`);
	}
	cached = parsed.data;
	return cached;
}
//#endregion
//#region src/lib/server/db.ts
function urlFor(store) {
	const e = env();
	return {
		operational: e.PG_URL_OPERATIONAL,
		clinical: e.PG_URL_CLINICAL,
		analytics: e.PG_URL_ANALYTICS,
		audit: e.PG_URL_AUDIT,
		channel: e.PG_URL_CHANNEL
	}[store];
}
var pools = /* @__PURE__ */ new Map();
function getPool(store) {
	const existing = pools.get(store);
	if (existing) return existing;
	const url = urlFor(store);
	if (!url) throw new Error(`store '${store}' is not configured (set PG_URL_${store.toUpperCase()}); the crisis help path does not depend on this and keeps working`);
	const pool = new pg.Pool({
		connectionString: url,
		max: 5,
		connectionTimeoutMillis: 4e3,
		query_timeout: 8e3
	});
	pools.set(store, pool);
	return pool;
}
function storeConfigured(store) {
	return Boolean(urlFor(store));
}
//#endregion
//#region src/lib/server/log.ts
/**
* The ONLY sanctioned logging surface (scripts/audit/log-scan.mjs forbids console.*
* elsewhere in server code). Structured, server-side, and content-free by contract:
* fields are whitelisted — no message bodies, no check-in values, no tokens, no
* cookies, no auth headers, ever (CLAUDE.md §4).
*/
var ALLOWED_FIELDS = /* @__PURE__ */ new Set([
	"eventType",
	"route",
	"status",
	"ms",
	"store",
	"ticketId",
	"accountId",
	"reason",
	"count",
	"kind",
	"name"
]);
function sanitise(fields) {
	const out = {};
	for (const [k, v] of Object.entries(fields)) if (ALLOWED_FIELDS.has(k)) out[k] = v;
	else out[`_dropped_${k}`] = true;
	return out;
}
function emit(level, msg, fields = {}) {
	const line = JSON.stringify({
		t: (/* @__PURE__ */ new Date()).toISOString(),
		level,
		msg,
		...sanitise(fields)
	});
	console[level === "info" ? "log" : level](line);
}
var log = {
	info: (msg, f) => emit("info", msg, f),
	warn: (msg, f) => emit("warn", msg, f),
	error: (msg, f) => emit("error", msg, f)
};
//#endregion
//#region src/lib/server/audit.ts
/**
* Append to the hash-chained audit log (events, NEVER health content — the chain
* trigger lives in the database, so entries are linked and tamper-evident even if
* this process is compromised). meta must contain ids/reasons only; callers are
* checked by scripts/audit/log-scan.mjs conventions.
*/
async function auditEvent(actor, eventType, meta = {}) {
	if (!storeConfigured("audit")) {
		log.error("audit_store_unavailable", { eventType });
		return;
	}
	try {
		await getPool("audit").query("INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)", [
			actor,
			eventType,
			JSON.stringify(meta)
		]);
	} catch (e) {
		log.error("audit_write_failed", { eventType });
	}
}
//#endregion
export { env as a, storeConfigured as i, log as n, getPool as r, auditEvent as t };
