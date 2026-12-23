import fs from 'node:fs';

/**
 * L739: for the browser tests only (playwright.config.ts sets E2E_REQUEST_LINES; the deployed app never runs `vite preview`).
 * One line when a request reaches the test server and one when it ends, so a page load that failed in CI can be placed:
 * never arrived, arrived and hung, or answered. Method, path, status and milliseconds only: no query, body, header or cookie.
 */
export function requestLines(file = process.env.E2E_REQUEST_LINES) {
  /** @param {{ middlewares: { use: (fn: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: () => void) => void) => void } }} server */
  const attach = (server) => {
    if (!file) return;
    fs.writeFileSync(file, '');
    let n = 0;
    server.middlewares.use((req, res, next) => {
      const id = ++n, started = Date.now(), what = `${req.method} ${String(req.url).split('?')[0]}`;
      /** @param {string} state */
      const line = (state) => {
        // L745: written before anything else runs. Two queued writes (fs.appendFile) could land in the wrong order.
        try { fs.appendFileSync(file, `${new Date().toISOString()} #${id} ${what} ${state}\n`); } catch { /* a lost note must never fail a request */ }
      };
      line('arrived');
      res.once('close', () => line(`${res.writableFinished ? res.statusCode : 'CLOSED BEFORE IT WAS ANSWERED'} after ${Date.now() - started} ms`));
      next();
    });
  };
  return { name: 'mcsa-e2e-request-lines', configureServer: attach, configurePreviewServer: attach };
}
