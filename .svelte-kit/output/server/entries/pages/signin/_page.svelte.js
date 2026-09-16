import { i as head, v as escape_html } from "../../../chunks/server.js";
//#region src/routes/signin/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { form } = $$props;
		head("iq265b", $$renderer, ($$renderer) => {
			$$renderer.title(($$renderer) => {
				$$renderer.push(`<title>Sign in</title>`);
			});
		});
		$$renderer.push(`<div class="signin svelte-iq265b"><h1 class="svelte-iq265b">Sign in</h1> <p class="sub svelte-iq265b">Your handle is a pseudonym. No real name, no phone, no email required.</p> `);
		if (form?.message) $$renderer.push(`<!--[0--><p class="err svelte-iq265b">${escape_html(form.message)}</p>`);
		else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <form method="POST" class="svelte-iq265b"><label class="svelte-iq265b">Handle <input name="handle" autocomplete="username" required="" class="svelte-iq265b"/></label> <label class="svelte-iq265b">Passphrase <input name="passphrase" type="password" autocomplete="current-password" required="" class="svelte-iq265b"/></label> <button class="svelte-iq265b">Sign in</button></form></div>`);
	});
}
//#endregion
export { _page as default };
