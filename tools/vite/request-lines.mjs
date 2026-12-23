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
    // L744: one stream, which writes in the order it is given. Separate appendFile calls could land out of order (seen in CI).
    const out = fs.createWriteStream(file, { flags: 'a' }).on('error', () => {});
    let n = 0;
    server.middlewares.use((req, res, next) => {
      const id = ++n, started = Date.now(), what = `${req.method} ${String(req.url).split('?')[0]}`;
      /** @param {string} state */
      const line = (state) => out.write(`${new Date().toISOString()} #${id} ${what} ${state}\n`);
      line('arrived');
      res.once('close', () => line(`${res.writableFinished ? res.statusCode : 'CLOSED BEFORE IT WAS ANSWERED'} after ${Date.now() - started} ms`));
      next();
    });
  };
  return { name: 'mcsa-e2e-request-lines', configureServer: attach, configurePreviewServer: attach };
}
