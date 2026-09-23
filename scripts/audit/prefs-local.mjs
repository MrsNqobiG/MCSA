#!/usr/bin/env node
/**
 * prefs-local — accessibility addendum v3.4, D4: an accessibility preference implies a disability
 * (health-adjacent special personal information, POPIA s26), so it lives on the device and NEVER
 * reaches the server — not a request body, a log line, a telemetry payload, an analytics column or
 * a segment. This audit fails the build if any server-side file, API route, migration, telemetry
 * or analytics code names such a key. Block B (the settings surface) is not built yet; this guard
 * exists first so it cannot be built wrong.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const KEYS = /\b(textSize|fontScale|highContrast|contrastMode|reducedMotion|reduceMotion|simplifiedView|simpleMode|readAloud|screenReader|a11y(Pref|Setting|Mode)s?|accessibilityPref\w*|dyslexi\w*|switchAccess|voiceAccess|talkback)\b/i;
const SCOPES = ['src/lib/server', 'src/routes/api', 'src/hooks.server.ts', 'src/service-worker.ts', 'db/migrations', 'tools/seed-demo.mjs', 'tools/fault-inject.mjs'];
function* walk(p) { const st = fs.statSync(p); if (st.isDirectory()) { for (const e of fs.readdirSync(p)) yield* walk(path.join(p, e)); } else yield p; }
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--[^\n]*/g, '').replace(/(^|[^:\\'"`])\/\/[^\n]*/g, '$1');
const fails = [];
for (const s of SCOPES) {
  const p = path.join(ROOT, s);
  if (!fs.existsSync(p)) continue;
  for (const f of walk(p)) {
    if (!/\.(ts|js|mjs|sql)$/.test(f)) continue;
    const m = strip(fs.readFileSync(f, 'utf8')).match(KEYS);
    if (m) fails.push(`${path.relative(ROOT, f)}: names an accessibility-preference key "${m[0]}" — preferences are device-local only (D4)`);
  }
}
if (fails.length) { console.error('FAIL prefs-local\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('PASS prefs-local — no accessibility-preference key in server code, API routes, migrations, telemetry or seeds');
