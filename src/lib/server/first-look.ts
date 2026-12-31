import type { IncomingMessage, ServerResponse } from 'node:http';
import shedCfg from '../../../config/load-shed.v0.json';
import { decide } from './load-shed.js';

/**
 * L1603: a page isn't worked out for a phone that has already gone (in a crowd his turn can come after he gave up). Never for anything
 * a man sends, an /api address, or help: every address that is never shed stays as it is, and so does anything about a crisis.
 */
export function mayLeave(method: string | undefined, url: string | undefined): boolean {
  if (method !== 'GET' || !url || /crisis/i.test(url)) return false;
  const path = url.split('?')[0];
  return !path.startsWith('/api/') && decide(path, 'GET', Infinity, shedCfg) !== null;
}

/**
 * L1602: the first thing the server does with every request (tools/vite/first-look.mjs puts it there).
 * What a man sent is kept even when his phone gives up before his turn. SvelteKit stops reading after the first piece until the page's own code
 * asks for it, and if he left in between it throws away what had arrived: his "I'm not safe" was answered as an empty request. With no
 * stopping, all that arrived is his request. The size limit (BODY_SIZE_LIMIT) still holds, and half a request is still refused.
 *
 * L1603: his leaving is read after his request, so it shows one or two turns of the event loop later. A phone that lost its signal says nothing: his page is
 * worked out as before.
 */
export function firstLook(req: IncomingMessage, res: ServerResponse, work: () => unknown): void {
  if (req.method !== 'GET' && req.method !== 'HEAD') req.pause = () => req;
  if (!mayLeave(req.method, req.url)) { work(); return; }
  setImmediate(() => setImmediate(() => { if (!res.closed && !req.socket.destroyed && !req.socket.readableEnded) work(); }));
}
