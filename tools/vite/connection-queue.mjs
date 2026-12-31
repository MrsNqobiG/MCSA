/**
 * L1600: how many new connections may wait at the door. Node lets 511 wait unless told otherwise and adapter-node has no setting
 * for it, so its one listen line is changed as the server is built. When the queue is full the system drops the next man's
 * first try without a word (docs/plan/many-visitors-results.md on helper/many-visitors-plan). If the line is not found, the build stops.
 * Guard: tests/tier1/connection-queue.test.ts, on the built server.
 */
const LINE = 'httpServer.listen({ path, host, port }, () => {';

/** @param {string} code */
export function longerQueue(code) {
  if (code.split(LINE).length !== 2) throw new Error('connection-queue: adapter-node no longer has the listen line this changes; look at it again (L1600)');
  return `import { WAITING, sayQueue } from '$lib/server/connection-queue';\n` + code.replace(LINE, 'httpServer.listen({ path, host, port, backlog: WAITING }, () => { sayQueue();');
}

/** @returns {import('vite').Plugin} */
export function connectionQueue() {
  return { name: 'mcsa-connection-queue', apply: 'build', transform: (code, id) => (/@sveltejs\/adapter-node\/src\/index\.js$/.test(id.replaceAll('\\', '/')) ? { code: longerQueue(code), map: null } : null) };
}
