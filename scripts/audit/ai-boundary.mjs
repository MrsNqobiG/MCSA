#!/usr/bin/env node
/**
 * ai-boundary — L75 (operator/OPERATOR_AI_v1.md; CLAUDE.md §2 [LOCKED]: no AI anywhere on the crisis path).
 * AI is allowed in exactly one place: the moderator assistant on reported posts. This audit fails the
 * build if that boundary moves:
 *   1. the Anthropic SDK (or any AI client) is imported anywhere outside src/lib/server/ai/;
 *   2. anything outside the allowed importer list imports the src/lib/server/ai/ folder;
 *   3. the AI folder imports crisis, triage, clinical, check-in, rights, identity, DM, mentor or
 *      crypto code, names the clinical store, or reads any clinical table;
 *   4. the AI folder stops running the keyword pre-sort before it sends (the distress screen-out).
 * Static: it catches what it greps for. The behaviour is proven in tests/tier1/ai-moderation.test.ts.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const AI_DIR = 'src/lib/server/ai';
const ALLOWED_IMPORTERS = ['src/routes/moderate/+page.server.ts'];
const AI_CLIENTS = /from\s+['"](@anthropic-ai\/sdk[^'"]*|openai|@google\/generative-ai|@mistralai\/[^'"]+|cohere-ai|ollama)['"]/;
const FORBIDDEN_IN_AI = [
  /from\s+['"][^'"]*\/(triage|checkin|crypto|rights|identity|dm|bookings|experts|posts|passkeys|mfa|monitor|monitor-core|reports)(\.ts|\.js)?['"]/,
  /getPool\(\s*['"](clinical|audit|analytics|channel|monitor)['"]\s*\)/,
  /\bclinical\./, /review_items/, /crisis_tickets/, /\bcheckins\b/, /mentor/i
];
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/[^\n]*/g, '$1');
function* walk(p) { if (!fs.existsSync(p)) return; for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isDirectory()) yield* walk(q); else yield q; } }
const fails = [];
const rel = (f) => path.relative(ROOT, f).replace(/\\/g, '/');

for (const f of walk(path.join(ROOT, 'src'))) {
  if (!/\.(ts|js|svelte)$/.test(f)) continue;
  const r = rel(f);
  const text = strip(fs.readFileSync(f, 'utf8'));
  const inAi = r.startsWith(AI_DIR + '/');
  if (!inAi && AI_CLIENTS.test(text)) fails.push(`${r}: imports an AI client outside ${AI_DIR}/ (the only place AI may live)`);
  if (!inAi && /from\s+['"][^'"]*\/server\/ai\//.test(text) && !ALLOWED_IMPORTERS.includes(r)) fails.push(`${r}: imports the AI folder — only ${ALLOWED_IMPORTERS.join(', ')} may`);
  if (inAi) for (const bad of FORBIDDEN_IN_AI) if (bad.test(text)) fails.push(`${r}: the AI folder reaches toward the crisis path / clinical store / private content (${bad})`);
}
const assist = path.join(ROOT, AI_DIR, 'moderation-assist.ts');
if (!fs.existsSync(assist)) fails.push(`${AI_DIR}/moderation-assist.ts is missing`);
else if (!/presortWith\(/.test(strip(fs.readFileSync(assist, 'utf8')))) fails.push(`${AI_DIR}/moderation-assist.ts no longer runs the keyword pre-sort before sending (distress screen-out)`);

if (fails.length) { console.error('FAIL ai-boundary\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`PASS ai-boundary — AI lives only in ${AI_DIR}/, is imported only by ${ALLOWED_IMPORTERS.join(', ')}, touches no crisis or clinical code, and screens distress out before sending`);
