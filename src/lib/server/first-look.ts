import type { IncomingMessage, ServerResponse } from 'node:http';

/**
 * L1602: the first thing the server does with every request (tools/vite/first-look.mjs puts it there).
 * What a man sent is kept even when his phone gives up before his turn. SvelteKit stops reading after the first piece until the page's own code
 * asks for it, and if he left in between it throws away what had arrived: his "I'm not safe" was answered as an empty request. With no
 * stopping, all that arrived is his request. The size limit (BODY_SIZE_LIMIT) still holds, and half a request is still refused.
 */
export function firstLook(req: IncomingMessage, _res: ServerResponse, work: () => unknown): void {
  if (req.method !== 'GET' && req.method !== 'HEAD') req.pause = () => req;
  work();
}
