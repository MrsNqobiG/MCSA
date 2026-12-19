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
 * CI-R2 (corrector A, 19 Dec 2026): a module is "imported" by `from '…'`, a bare `import '…'`, a dynamic `import('…')`
 * or `require('…')`; .mjs/.cjs/.jsx/.tsx under src/ are read; and a direct HTTP call to a model API host outside the AI
 * folder fails too (no SDK is needed to use a model).
 * Static: it catches what it greps for. The behaviour is proven in tests/tier1/ai-moderation.test.ts.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const AI_DIR = 'src/lib/server/ai';
const ALLOWED_IMPORTERS = ['src/routes/moderate/+page.server.ts'];
// any way a module specifier is named: from '…' · import '…' · import('…') · require('…')
const SPEC = (/** @type {string} */ inner) => new RegExp(`(?:\\bfrom\\s*|\\bimport\\s*\\(?\\s*|\\brequire\\s*\\(\\s*)['"\`](${inner})['"\`]`);
const AI_CLIENTS = SPEC(`@anthropic-ai\\/[^'"\`]*|openai(?:\\/[^'"\`]*)?|@google\\/(?:generative-ai|genai)[^'"\`]*|@mistralai\\/[^'"\`]+|cohere-ai|ollama|@ai-sdk\\/[^'"\`]+|ai|@aws-sdk\\/client-bedrock[^'"\`]*|groq-sdk|together-ai|replicate`);
const MODEL_HOSTS = /\b(?:api\.anthropic\.com|api\.openai\.com|generativelanguage\.googleapis\.com|aiplatform\.googleapis\.com|api\.mistral\.ai|api\.cohere\.(?:ai|com)|bedrock-runtime\.[a-z0-9-]+\.amazonaws\.com|openrouter\.ai|api\.together\.xyz|api\.groq\.com|api\.replicate\.com|[a-z0-9-]+\.openai\.azure\.com|localhost:11434|127\.0\.0\.1:11434)\b/i;
const AI_FOLDER_IMPORT = SPEC(`[^'"\`]*\\/server\\/ai(?:\\/[^'"\`]*)?`);
const FORBIDDEN_IN_AI = [
  SPEC(`[^'"\`]*\\/(?:triage|checkin|crypto|rights|identity|dm|bookings|experts|posts|passkeys|mfa|monitor|monitor-core|reports)(?:\\.ts|\\.js|\\.mjs)?`),
  /getPool\(\s*['"`](clinical|audit|analytics|channel|monitor)['"`]\s*\)/, // CI-R2: backticks too
  /\bclinical\./, /review_items/, /crisis_tickets/, /\bcheckins\b/, /mentor/i
];
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/[^\n]*/g, '$1');
function* walk(p) { if (!fs.existsSync(p)) return; for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isDirectory()) yield* walk(q); else yield q; } }
const fails = [];
const rel = (f) => path.relative(ROOT, f).replace(/\\/g, '/');

for (const f of walk(path.join(ROOT, 'src'))) {
  if (!/\.(ts|js|mjs|cjs|jsx|tsx|svelte)$/.test(f)) continue;
  const r = rel(f);
  const text = strip(fs.readFileSync(f, 'utf8'));
  const inAi = r.startsWith(AI_DIR + '/');
  if (!inAi && AI_CLIENTS.test(text)) fails.push(`${r}: imports an AI client outside ${AI_DIR}/ (the only place AI may live)`);
  if (!inAi && MODEL_HOSTS.test(text)) fails.push(`${r}: calls a model API host directly outside ${AI_DIR}/ ("${text.match(MODEL_HOSTS)[0]}")`);
  if (!inAi && AI_FOLDER_IMPORT.test(text) && !ALLOWED_IMPORTERS.includes(r)) fails.push(`${r}: imports the AI folder — only ${ALLOWED_IMPORTERS.join(', ')} may`);
  if (inAi) for (const bad of FORBIDDEN_IN_AI) if (bad.test(text)) fails.push(`${r}: the AI folder reaches toward the crisis path / clinical store / private content (${bad})`);
}
const assist = path.join(ROOT, AI_DIR, 'moderation-assist.ts');
if (!fs.existsSync(assist)) fails.push(`${AI_DIR}/moderation-assist.ts is missing`);
else if (!/presortWith\(/.test(strip(fs.readFileSync(assist, 'utf8')))) fails.push(`${AI_DIR}/moderation-assist.ts no longer runs the keyword pre-sort before sending (distress screen-out)`);

if (fails.length) { console.error('FAIL ai-boundary\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`PASS ai-boundary — AI lives only in ${AI_DIR}/, is imported only by ${ALLOWED_IMPORTERS.join(', ')}, touches no crisis or clinical code, and screens distress out before sending`);
