import { a as env, n as log, r as getPool, t as auditEvent } from "./audit.js";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
var triage_v0_default = {
	version: "v0",
	status: "CLINICIAN-UNSIGNED",
	note: "Two-axis triage config (NODE A7). EVERY value here is a placeholder pending clinician sign-off — the mechanism is real, the numbers are not. Reachability (Axis B) never lowers the severity tier (Axis A).",
	tiers: {
		"1": {
			"label": "imminent",
			"action": "surface_lines_and_broadcast"
		},
		"2": {
			"label": "urgent",
			"action": "human_queue_priority"
		},
		"3": {
			"label": "concern",
			"action": "human_queue"
		}
	},
	sourceDefaults: {
		"help_not_safe": 1,
		"help_other_danger": 1,
		"checkin_heavy": 2,
		"composer_lexicon_match": 2
	},
	tier1TimeoutSeconds: 120,
	backupRosterOnTimeout: true
};
//#endregion
//#region src/lib/server/crypto.ts
/**
* Field-level AES-256-GCM for the clinical store (Data-Lifecycle t4/t6).
* Wire format: iv(12) || authTag(16) || ciphertext. The key lives only in
* CLINICAL_FIELD_KEY (separate from DB credentials) and never reaches the database.
* Never roll your own crypto — this is Node's built-in AES-GCM, standard layout.
*/
function key() {
	const k = env().CLINICAL_FIELD_KEY;
	if (!k) throw new Error("CLINICAL_FIELD_KEY not configured");
	return Buffer.from(k, "hex");
}
function encryptField(plaintext) {
	const iv = randomBytes(12);
	const cipher = createCipheriv("aes-256-gcm", key(), iv);
	const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
	return Buffer.concat([
		iv,
		cipher.getAuthTag(),
		ct
	]);
}
function decryptField(blob) {
	const iv = blob.subarray(0, 12);
	const tag = blob.subarray(12, 28);
	const ct = blob.subarray(28);
	const decipher = createDecipheriv("aes-256-gcm", key(), iv);
	decipher.setAuthTag(tag);
	return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}
//#endregion
//#region src/lib/server/triage.ts
function defaultTier(source, hint) {
	const d = triage_v0_default.sourceDefaults;
	if (source === "help" && hint === "not_safe") return d.help_not_safe;
	if (source === "help" && hint === "other_danger") return d.help_other_danger;
	if (source === "checkin" && hint === "heavy") return d.checkin_heavy;
	if (source === "composer") return d.composer_lexicon_match;
	return null;
}
async function raiseTicket(opts) {
	const clinical = getPool("clinical");
	const tier = defaultTier(opts.source, opts.hint);
	const contentEnc = opts.text ? encryptField(opts.text) : null;
	const isTier1 = tier === 1;
	const timeoutAt = isTier1 ? new Date(Date.now() + triage_v0_default.tier1TimeoutSeconds * 1e3) : null;
	const { rows } = await clinical.query(`INSERT INTO clinical.crisis_tickets (raised_by, source, severity_tier, content_enc, status, timeout_at)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`, [
		opts.raisedBy,
		opts.source,
		tier,
		contentEnc,
		isTier1 ? "broadcast" : "open",
		timeoutAt
	]);
	const ticketId = rows[0].id;
	await clinical.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'created', $2)`, [ticketId, JSON.stringify({
		source: opts.source,
		tier
	})]);
	await auditEvent(opts.raisedBy ?? "anonymous", "ticket.created", {
		ticketId,
		source: opts.source,
		tier
	});
	if (isTier1) {
		await clinical.query(`INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, 'broadcast')`, [ticketId]);
		await auditEvent("system", "ticket.broadcast", { ticketId });
		log.info("tier1_broadcast", { ticketId });
	}
	return {
		ticketId,
		tier,
		broadcast: isTier1
	};
}
/** First-to-claim: atomic — exactly one expert wins the UPDATE. */
async function claimTicket(ticketId, expertId) {
	const clinical = getPool("clinical");
	const { rowCount } = await clinical.query(`UPDATE clinical.crisis_tickets
       SET status = 'claimed', claimed_by = $2, claimed_at = now()
     WHERE id = $1 AND status IN ('open','broadcast','fallback')`, [ticketId, expertId]);
	const won = (rowCount ?? 0) > 0;
	if (won) {
		await clinical.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'claimed', $2)`, [ticketId, JSON.stringify({ expertId })]);
		await auditEvent(expertId, "ticket.claimed", { ticketId });
	}
	return won;
}
/**
* Timeout sweep: unclaimed Tier-1 tickets past timeout fall back to the backup roster
* and strengthen the external-helpline prompt. Invoked on expert-dashboard reads and
* by the interval in hooks (no client polling — data-cost respect).
*/
async function sweepTimeouts() {
	const clinical = getPool("clinical");
	const { rows } = await clinical.query(`UPDATE clinical.crisis_tickets
       SET status = 'fallback'
     WHERE status = 'broadcast' AND timeout_at IS NOT NULL AND timeout_at < now()
     RETURNING id`);
	for (const r of rows) {
		await clinical.query(`INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, 'timeout')`, [r.id]);
		await clinical.query(`INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, 'fallback')`, [r.id]);
		await auditEvent("system", "ticket.timeout_fallback", { ticketId: r.id });
	}
	if (rows.length) log.warn("tier1_timeouts_swept", { count: rows.length });
	return rows.length;
}
//#endregion
export { decryptField as i, raiseTicket as n, sweepTimeouts as r, claimTicket as t };
