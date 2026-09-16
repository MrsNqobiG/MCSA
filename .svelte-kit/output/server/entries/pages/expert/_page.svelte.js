import { _ as attr, i as head, r as ensure_array_like, t as attr_class, v as escape_html } from "../../../chunks/server.js";
//#region src/routes/expert/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data, form } = $$props;
		head("15nv9sl", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Expert dashboard</title>`);
			});
		});
		$$renderer.push(`<div class="dash svelte-15nv9sl"><h1 class="svelte-15nv9sl">On-call queue</h1> <p class="demo svelte-15nv9sl">Demo data — prototype build. Roster is demo-configured.</p> `);
		if (form?.message) $$renderer.push(`<!--[0--><p class="err svelte-15nv9sl">${escape_html(form.message)}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (form?.claimed === false) $$renderer.push(`<!--[0--><p class="err svelte-15nv9sl">Another expert claimed this ticket first.</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (form?.content) $$renderer.push(`<!--[0--><div class="content svelte-15nv9sl"><h2 class="svelte-15nv9sl">Ticket content</h2> <p class="svelte-15nv9sl">${escape_html(form.content)}</p></div>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (data.tickets.length === 0) $$renderer.push(`<!--[0--><p class="empty svelte-15nv9sl">No open tickets.</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <!--[-->`);
		const each_array = ensure_array_like(data.tickets);
		for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
			let t = each_array[$$index];
			$$renderer.push(`<div${attr_class("ticket svelte-15nv9sl", void 0, { "tier1": t.severity_tier === 1 })}><div class="row svelte-15nv9sl"><span class="tier svelte-15nv9sl">${escape_html(t.severity_tier ? `Tier ${t.severity_tier}` : "Unassessed")}</span> <span class="src svelte-15nv9sl">${escape_html(t.source)}</span> <span class="status svelte-15nv9sl">${escape_html(t.status)}</span></div> <div class="row meta svelte-15nv9sl"><span>${escape_html(new Date(t.created_at).toLocaleTimeString())}</span> `);
			if (t.timeout_at) $$renderer.push(`<!--[0--><span>fallback at ${escape_html(new Date(t.timeout_at).toLocaleTimeString())}</span>`);
			else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div> <div class="row svelte-15nv9sl"><form method="POST" action="?/claim"><input type="hidden" name="ticketId"${attr("value", t.id)}/> <button class="svelte-15nv9sl">Claim</button></form> <form method="POST" action="?/view" class="viewform svelte-15nv9sl"><input type="hidden" name="ticketId"${attr("value", t.id)}/> <input name="why" placeholder="Why do you need to view this? (logged)" required="" class="svelte-15nv9sl"/> <button class="ghost svelte-15nv9sl">View</button></form></div></div>`);
		}
		$$renderer.push(`<!--]--></div>`);
	});
}
//#endregion
export { _page as default };
