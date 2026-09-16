import { i as head } from "../../chunks/server.js";
//#region src/routes/+page.svelte
function _page($$renderer) {
	head("1uha8ag", $$renderer, ($$renderer) => {
		$$renderer.title(($$renderer) => {
			$$renderer.push(`<title>Men's Conference SA</title>`);
		});
	});
	$$renderer.push(`<div class="landing svelte-1uha8ag"><p class="eyebrow svelte-1uha8ag">Men's Conference · South Africa</p> <h1 class="svelte-1uha8ag">Majita. Real talk. Real backup.</h1> <p class="tag svelte-1uha8ag">You're not carrying this alone, mfethu.</p> <a class="enter svelte-1uha8ag" href="/home">Take me to majita</a> <a class="need svelte-1uha8ag" href="/crisis">I need help now</a> <p class="note svelte-1uha8ag">Help is always one tap away — no account needed.</p> <p class="demo svelte-1uha8ag">Demo data — prototype build. Nothing here is a real person.</p></div>`);
}
//#endregion
export { _page as default };
