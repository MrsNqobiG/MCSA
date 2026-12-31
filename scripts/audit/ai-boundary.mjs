#!/usr/bin/env node
/**
 * ai-boundary — L75 (operator/OPERATOR_AI_v1.md; CLAUDE.md §2 [LOCKED]: no AI anywhere on the crisis path).
 * AI is allowed in exactly one place: the moderator assistant on reported posts. This audit fails the
 * build if that boundary moves:
 *   1. the Anthropic SDK (or any AI client) is imported anywhere outside src/lib/server/ai/;
 *   2. anything outside the allowed importer list imports the src/lib/server/ai/ folder;
 *   3. the AI folder imports crisis, triage, clinical, check-in, rights, identity, DM, mentor or
 *      crypto code, names the clinical store, or reads any clinical table;
 *   (1 to 3 count every form of import, in every kind of file and through other files; L1011)
 *   4. the AI folder stops running the keyword pre-sort before it sends (the distress screen-out).
 *   5. src/ loads a package, or names a web host, that is not on the lists below, or the AI's key outside its place. A
 *      model needs no client of its own: a plain web call will do, so what is not known here is stopped (L1011).
 * Static: it catches what it greps for. The behaviour is proven in tests/tier1/ai-moderation.test.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileAt, localPath, modulesOf, reachedFrom } from './lib/modules.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const AI_DIR = 'src/lib/server/ai';
const ALLOWED_IMPORTERS = ['src/routes/moderate/+page.server.ts'];
/** What the app loads today. A new package on this list is a decision: it is read first, and it is no AI client. */
const PACKAGES = /^(svelte|@sveltejs\/kit|sveltekit-superforms|\$app|\$env)(\/|$)|^(zod|pg|argon2|bits-ui|otplib|web-push|virtual:saved-files|@simplewebauthn\/(browser|server)|@internationalized\/date|node:(crypto|fs|path|perf_hooks))$/;
const HOSTS = new Set(['wa.me', 'www.w3.org', 'svelte.dev']);
const MODEL = /\b(?:[\w-]+\.)*(?:anthropic|openai|mistral|cohere|groq|openrouter|together|huggingface|replicate|perplexity|deepseek)\.(?:com|ai|co|org|xyz)\b|\b(?:generativelanguage|aiplatform)\.googleapis\.com\b|\bbedrock[\w.-]*\.amazonaws\.com\b/i;
const KEY = /\b(?:ANTHROPIC|OPENAI|GEMINI|MISTRAL)_\w*KEY\b/;
const KEY_PLACES = ['src/env.ts', 'src/lib/server/env.ts'];
/** The only server files the AI folder may load, straight or through another. None of them holds his words. */
const AI_MAY_LOAD = /^src\/lib\/server\/(?:ai\/.*|(?:db|audit|audit-queue|env|private-env|log|metrics)(?:\.[jt]s)?)$/;
const FORBIDDEN_IN_AI = [
  /getPool\(\s*['"`](clinical|audit|analytics|channel|monitor)['"`]\s*\)/,
  /\bclinical\./, /review_items/, /crisis_tickets/, /\bcheckins\b/, /mentor/i
];
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/[^\n]*/g, '$1');
function* walk(p) { if (!fs.existsSync(p)) return; for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isDirectory()) yield* walk(q); else yield q; } }
const fails = [];
const rel = (f) => path.relative(ROOT, f).replace(/\\/g, '/');

for (const f of walk(path.join(ROOT, 'src'))) {
  if (!/\.(svelte|html|[cm]?[jt]sx?)$/.test(f)) continue;
  const r = rel(f);
  const raw = fs.readFileSync(f, 'utf8'), text = strip(raw);
  const inAi = r.startsWith(AI_DIR + '/');
  if (inAi) { for (const bad of FORBIDDEN_IN_AI) if (bad.test(text)) fails.push(`${r}: the AI folder reaches toward the crisis path / clinical store / private content (${bad})`); continue; }
  if (!r.endsWith('.html')) {
    const { specs, unread } = modulesOf(r, raw);
    for (const u of unread) fails.push(`${r}: loads a module whose name is only known later, so nobody can read what it is (${u})`);
    for (const spec of specs) {
      const local = localPath(r, spec), to = local && (fileAt(ROOT, local) ?? local);
      if (!to) { if (!PACKAGES.test(spec)) fails.push(`${r}: loads "${spec}", which is not on the list of known packages (AI may live only in ${AI_DIR}/)`); }
      else if ((to + '/').startsWith(AI_DIR + '/') && !ALLOWED_IMPORTERS.includes(r)) fails.push(`${r}: imports the AI folder — only ${ALLOWED_IMPORTERS.join(', ')} may`);
      else if (ALLOWED_IMPORTERS.includes(to)) fails.push(`${r}: loads ${to}, which may use the AI, and so reaches it too`);
    }
  }
  const hosts = [...text.matchAll(/\b(?:https?|wss?):\/\/([a-z0-9][\w.-]*)/gi)].map((m) => m[1].toLowerCase()).filter((h) => !HOSTS.has(h));
  for (const h of new Set([...hosts, ...(text.match(MODEL) ?? [])])) fails.push(`${r}: names the web host "${h}", which is not on the list of known hosts`);
  if (KEY.test(text) && !KEY_PLACES.includes(r)) fails.push(`${r}: names the key of an AI service outside ${AI_DIR}/`);
}
const aiFiles = [...walk(path.join(ROOT, AI_DIR))].map(rel);
for (const [f, via] of reachedFrom(ROOT, aiFiles)) if (/^src\/(lib\/server|routes)\//.test(f) && !AI_MAY_LOAD.test(f)) fails.push(`${via}: loads ${f}, and the AI folder reaches it — it may load no crisis, clinical or private code`);
const assist = path.join(ROOT, AI_DIR, 'moderation-assist.ts');
if (!fs.existsSync(assist)) fails.push(`${AI_DIR}/moderation-assist.ts is missing`);
else if (!/presortWith\(/.test(strip(fs.readFileSync(assist, 'utf8')))) fails.push(`${AI_DIR}/moderation-assist.ts no longer runs the keyword pre-sort before sending (distress screen-out)`);

if (fails.length) { console.error('FAIL ai-boundary\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`PASS ai-boundary — AI lives only in ${AI_DIR}/, is imported only by ${ALLOWED_IMPORTERS.join(', ')}, touches no crisis or clinical code, and screens distress out before sending`);
