import { i as head } from "../../../chunks/server.js";
//#region src/routes/crisis/+page.svelte
function _page($$renderer) {
	head("zky5j6", $$renderer, ($$renderer) => {
		$$renderer.title(($$renderer) => {
			$$renderer.push(`<title>What do you need right now?</title>`);
		});
	});
	$$renderer.push(`<div class="crisis svelte-zky5j6"><h1 class="svelte-zky5j6">What do you need right now?</h1> <a class="intent svelte-zky5j6" href="/help">Talk to a human now</a> <a class="intent svelte-zky5j6" href="/help">Text instead of calling</a> <a class="intent urgent svelte-zky5j6" href="/help">I'm not safe right now</a> <a class="intent svelte-zky5j6" href="/help">Someone else is in danger</a> <a class="back svelte-zky5j6" href="/">Go back</a></div>`);
}
//#endregion
export { _page as default };
