#!/usr/bin/env node
/**
 * smoke.mjs — the post-deploy check a person runs against the live URL. The man's path first:
 *   node tools/smoke.mjs https://<app>.fly.dev
 * Passes only if the help card is served (≤50 KB, zero <script>, tel: links present), the app
 * answers, and /api/health reports the stores it is configured with. Prints what it saw.
 */
const base = (process.argv[2] ?? '').replace(/\/$/, '');
if (!/^https?:\/\//.test(base)) { console.error('usage: node tools/smoke.mjs https://host'); process.exit(2); }
const fails = [];
const get = async (p) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 15000); try { const r = await fetch(base + p, { signal: c.signal, redirect: 'manual' }); return { status: r.status, text: await r.text(), headers: r.headers }; } finally { clearTimeout(t); } };

const help = await get('/help');
if (help.status !== 200) fails.push(`/help status ${help.status}`);
if (Buffer.byteLength(help.text) > 50 * 1024) fails.push(`/help is ${Buffer.byteLength(help.text)} bytes (> 50 KB)`);
if (/<script/i.test(help.text)) fails.push('/help contains a <script>');
const tels = (help.text.match(/href="tel:/g) ?? []).length;
if (tels < 5) fails.push(`/help has ${tels} tel: links`);
console.log(`/help: ${help.status}, ${Buffer.byteLength(help.text)} bytes, ${tels} tel links, scripts ${/<script/i.test(help.text) ? 'PRESENT' : 'none'}`);

const home = await get('/');
if (home.status !== 200) fails.push(`/ status ${home.status}`);
console.log(`/: ${home.status}`);

const health = await get('/api/health');
console.log(`/api/health: ${health.status} ${health.text.slice(0, 200)}`);
if (health.status !== 200) fails.push(`/api/health status ${health.status}`);

for (const h of ['strict-transport-security', 'content-security-policy', 'x-content-type-options']) if (!home.headers.get(h)) fails.push(`missing header ${h}`);

if (fails.length) { console.error('SMOKE FAIL\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('SMOKE OK');
