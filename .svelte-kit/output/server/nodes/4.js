import * as server from '../entries/pages/expert/_page.server.ts.js';

export const index = 4;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/expert/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/expert/+page.server.ts";
export const imports = ["_app/immutable/nodes/4.DubgFjpm.js","_app/immutable/chunks/Dolne815.js","_app/immutable/chunks/xihTtKlq.js"];
export const stylesheets = ["_app/immutable/assets/4.BrEyco2w.css"];
export const fonts = [];
