import * as server from '../entries/pages/signin/_page.server.ts.js';

export const index = 6;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/signin/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/signin/+page.server.ts";
export const imports = ["_app/immutable/nodes/6.BPgE49PN.js","_app/immutable/chunks/Dolne815.js","_app/immutable/chunks/xihTtKlq.js"];
export const stylesheets = ["_app/immutable/assets/6.B8WdWbVJ.css"];
export const fonts = [];
