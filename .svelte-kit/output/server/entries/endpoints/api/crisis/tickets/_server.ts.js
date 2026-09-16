import { n as raiseTicket } from "../../../../../chunks/triage.js";
import { i as storeConfigured } from "../../../../../chunks/audit.js";
import { json } from "@sveltejs/kit";
import { z } from "zod";
//#region src/routes/api/crisis/tickets/+server.ts
/**
* Raise a crisis ticket. DELIBERATELY NO RATE LIMITER on this route — the crisis
* path fails open (CLAUDE.md §4). If the clinical store is down or unconfigured,
* the response still points at the cached card: nothing stands between a man and
* the numbers.
*/
var Body = z.object({
	source: z.enum([
		"composer",
		"checkin",
		"help",
		"dm",
		"manual"
	]),
	hint: z.enum([
		"not_safe",
		"other_danger",
		"heavy"
	]).optional(),
	text: z.string().max(5e3).optional()
});
var POST = async ({ request, locals }) => {
	let parsed;
	try {
		parsed = Body.safeParse(await request.json());
	} catch {
		parsed = {
			success: false,
			error: null
		};
	}
	if (!parsed.success) return json({
		ok: false,
		helpUrl: "/help"
	}, { status: 400 });
	if (!storeConfigured("clinical")) return json({
		ok: false,
		helpUrl: "/help",
		reason: "store_unavailable"
	}, { status: 503 });
	try {
		const res = await raiseTicket({
			raisedBy: locals.session?.accountId ?? null,
			source: parsed.data.source,
			hint: parsed.data.hint,
			text: parsed.data.text
		});
		return json({
			ok: true,
			ticketId: res.ticketId,
			tier: res.tier,
			helpUrl: "/help"
		});
	} catch {
		return json({
			ok: false,
			helpUrl: "/help",
			reason: "error"
		}, { status: 500 });
	}
};
//#endregion
export { POST };
