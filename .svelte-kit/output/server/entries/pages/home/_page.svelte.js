import { i as head } from "../../../chunks/server.js";
//#region src/routes/home/+page.svelte
function _page($$renderer) {
	head("1j6ictg", $$renderer, ($$renderer) => {
		$$renderer.title(($$renderer) => {
			$$renderer.push(`<title>Majita feed</title>`);
		});
	});
	$$renderer.push(`<div class="stub svelte-1j6ictg"><h1 class="svelte-1j6ictg">Majita feed</h1> <p class="svelte-1j6ictg">The community feed lands in milestone M4. This screen exists so the crisis path is provable from everywhere first.</p> <p class="demo svelte-1j6ictg">Demo data — prototype build.</p> <a href="/" class="svelte-1j6ictg">Back to landing</a></div>`);
}
//#endregion
export { _page as default };
