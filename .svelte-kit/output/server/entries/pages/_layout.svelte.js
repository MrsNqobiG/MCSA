import "../../chunks/server.js";
//#region src/routes/+layout.svelte
function _layout($$renderer, $$props) {
	let { children } = $$props;
	$$renderer.push(`<div class="shell svelte-12qhfyh"><a class="help-now svelte-12qhfyh" href="/crisis" data-sveltekit-preload-data="off">I need help now</a> <main class="svelte-12qhfyh">`);
	children($$renderer);
	$$renderer.push(`<!----></main></div>`);
}
//#endregion
export { _layout as default };
