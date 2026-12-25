// Pictures of every variation in specs.js, in the app's real styles. Run `npm run build` in the repo first. See README.md.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from '@playwright/test';
const HERE = import.meta.dirname, C = path.resolve(HERE, '../../build/client'), A = C + '/_app/immutable/assets';
fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });
(async () => {
  const pages = (await import('./dist/entry.js')).run();
  const css = ['0', 'look', 'kit'].map((n) => fs.readdirSync(A).find((f) => f.startsWith(n + '.') && f.endsWith('.css')));
  const html = (p) => `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${p.name}</title>${css.map((f) => `<link rel="stylesheet" href="/_app/immutable/assets/${f}">`).join('')}${p.head}</head><body>${p.body}</body></html>`;
  const srv = http.createServer((q, r) => { const m = q.url.match(/^\/v(\d+)$/); if (m) { r.setHeader('content-type', 'text/html'); return r.end(html(pages[m[1]])); } const f = path.join(C, path.normalize(q.url.split('?')[0])); if (!f.startsWith(C) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('.css') ? 'text/css' : 'font/woff2'); r.end(fs.readFileSync(f)); }).listen(4199);
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 360, height: 700 }, deviceScaleFactor: 2 }); const meta = [];
  for (let i = 0; i < pages.length; i++) { await pg.goto('http://localhost:4199/v' + i); await pg.evaluate(() => document.fonts.ready); const over = await pg.evaluate(() => document.documentElement.scrollWidth > 360); const f = `${pages[i].code}-${pages[i].i + 1}.jpg`.toLowerCase(); await pg.screenshot({ path: path.join(HERE, 'out', f), fullPage: true, type: 'jpeg', quality: 82 }); const { code, screen, name, why } = pages[i]; meta.push({ code, screen, name, why, f, over }); }
  fs.writeFileSync(path.join(HERE, 'out', 'meta.json'), JSON.stringify(meta)); console.log(meta.filter((m) => m.over).map((m) => m.f)); await b.close(); srv.close();
})().catch((e) => { console.error(String(e).slice(0, 1500)); process.exit(1); });
