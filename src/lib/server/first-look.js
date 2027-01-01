/** What a man writes is far smaller: 5,000 letters of a post at most, 45 kB of a form if every letter takes nine. */
export const SMALL = 64 * 1024;

/**
 * L1602: the first thing the server does with every request (tools/vite/first-look.mjs puts it there).
 * What a man sent is kept even when his phone gives up before his turn. SvelteKit stops reading after the first piece until the page's own code
 * asks for it, and if he left in between it throws away what had arrived: his "I'm not safe" was answered as an empty request. With no
 * stopping, all that arrived is his request. Half a request is still refused.
 * Only when the size is said in front and is small: it is read before anybody has looked at who he is, so a big one (a professional's paper) waits as before.
 * @param {import('node:http').IncomingMessage} req @param {unknown} _res @param {() => unknown} work
 */
export function firstLook(req, _res, work) {
  if (Number(req.headers['content-length']) <= SMALL) req.pause = () => req;
  work();
}
