#!/usr/bin/env node
/**
 * ci-pins — L64 (benchmark register §6/§7: OpenSSF Scorecard "pinned dependencies" and "token
 * permissions"; OWASP Top 10:2025 A03 supply chain). The CI evidence this build leans on is only as
 * trustworthy as the workflow that produces it (audit plan v3, U15). Fails if any workflow:
 *   1. uses an action by a movable tag or branch instead of a full 40-character commit SHA;
 *   2. grants anything but read at the WORKFLOW level (write belongs on the one job that needs it);
 *   3. drops the runtime dependency audit step, or the SBOM step (L73);
 *   4. drops the e2e skip gate (L77: scripts/audit/e2e-skips.mjs after the browser tests);
 *   5. (L79) grants write to any job but `report`, or drops a browser from the e2e matrix — every one of the five
 *      projects in playwright.config.ts must run in CI.
 * Static: it checks the YAML text, so it catches what it greps for.
 *
 * CI-F13..F17 (corrector A, 19 Dec 2026): each workflow is now PARSED (the strict subset parser below in this
 * file, self-contained so the audit runs alone; anything it cannot read fails), and the checks below run on the parsed object, so flow style
 * (`- { uses: x@v4 }`, `permissions: { contents: write }`) no longer slips past line regexes:
 *   6. the file must be valid YAML in the supported subset;
 *   7. every `uses:` (steps and reusable-workflow jobs) is SHA-pinned;
 *   8. no `pull_request_target` trigger (it runs with a write token and secrets on code from forks);
 *   9. write permission on any job of any workflow except ci.yml's `report`; `write-all` anywhere;
 *  10. no deploy or publish from CI (CLAUDE.md §12.2): a run: block or action that deploys, publishes or pushes
 *      an image fails.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', '..');
const DIR = path.join(ROOT, '.github', 'workflows');
const fails = [];
const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => /\.ya?ml$/.test(f)) : [];
if (!files.length) { console.error('FAIL ci-pins: no workflow files found'); process.exit(1); }

/**
 * A strict parser for the YAML subset GitHub workflows use — CI-F13..F17 (corrector A, 19 Dec 2026).
 * No YAML library is a direct dependency (adding one is a CLAUDE.md §12.3 stop), and line regexes missed flow
 * style (`- { uses: x@v4 }`, `permissions: { contents: write }`) and never noticed a file that is not YAML at all.
 *
 * Supported: block mappings and sequences by indentation, `- key: value` items, single-line flow mappings and
 * sequences (nested), plain / single- / double-quoted scalars, `|` and `>` block scalars (with -/+), comments.
 * Anything else (anchors, aliases, tags, multi-line flow, tabs for indentation, a dedent onto an indentation that
 * no open block uses, an empty key) THROWS: the gate treats "outside the subset" as invalid, never as passing.
 * Scalars stay strings (no number/boolean typing): the audit compares text.
 */

/** @param {string} msg @param {number} n */
const err = (msg, n) => new Error(`line ${n + 1}: ${msg}`);

/** Strip a trailing comment (a # after whitespace, outside quotes). @param {string} s */
function uncomment(s) {
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '\\' && q === '"') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i).trimEnd();
  }
  return s.trimEnd();
}

/** Parse a flow value / scalar. @param {string} s @param {number} n */
function scalar(s, n) {
  s = s.trim();
  if (s === '') return null;
  if (s[0] === '{' || s[0] === '[') {
    const p = { i: 0, s };
    const v = flow(p, n);
    if (p.s.slice(p.i).trim() !== '') throw err(`text after a flow collection: "${p.s.slice(p.i)}"`, n);
    return v;
  }
  if (/^[&*!]/.test(s)) throw err(`anchors, aliases and tags are outside the supported subset`, n);
  if (s[0] === '"') { if (!/^"(?:\\.|[^"\\])*"$/.test(s)) throw err('unterminated double-quoted string', n); return JSON.parse(s); }
  if (s[0] === "'") { if (!/^'(?:''|[^'])*'$/.test(s)) throw err('unterminated single-quoted string', n); return s.slice(1, -1).replace(/''/g, "'"); }
  if (/^[\]}]/.test(s)) throw err(`stray "${s[0]}"`, n);
  return s;
}

/** @param {{i:number,s:string}} p @param {number} n @returns {any} */
function flow(p, n) {
  const ws = () => { while (p.i < p.s.length && /\s/.test(p.s[p.i])) p.i++; };
  const atom = () => {
    ws();
    const c = p.s[p.i];
    if (c === '{' || c === '[') return flow(p, n);
    if (c === '"' || c === "'") {
      const m = p.s.slice(p.i).match(c === '"' ? /^"(?:\\.|[^"\\])*"/ : /^'(?:''|[^'])*'/);
      if (!m) throw err('unterminated string in a flow collection', n);
      p.i += m[0].length;
      return scalar(m[0], n);
    }
    const m = p.s.slice(p.i).match(/^[^,{}\[\]]*/);
    p.i += m[0].length;
    return m[0].trim();
  };
  ws();
  const open = p.s[p.i++];
  const close = open === '{' ? '}' : ']';
  /** @type {any} */
  const out = open === '{' ? {} : [];
  ws();
  if (p.s[p.i] === close) { p.i++; return out; }
  for (;;) {
    if (open === '{') {
      ws();
      let key;
      const c0 = p.s[p.i];
      if (c0 === '"' || c0 === "'") key = String(atom());
      else {
        const m = p.s.slice(p.i).match(/^[^,:{}\[\]"']+/);
        if (!m) throw err('expected a key in a flow mapping', n);
        p.i += m[0].length;
        key = m[0].trim();
      }
      if (!key) throw err('empty key in a flow mapping', n);
      ws();
      if (p.s[p.i] !== ':') throw err(`expected ":" after "${key}" in a flow mapping`, n);
      p.i++;
      if (Object.prototype.hasOwnProperty.call(out, key)) throw err(`duplicate key "${key}"`, n);
      ws();
      out[key] = p.s[p.i] === ',' || p.s[p.i] === '}' ? null : atom();
    } else out.push(atom());
    ws();
    const c = p.s[p.i++];
    if (c === close) return out;
    if (c !== ',') throw err(`expected "," or "${close}" in a flow collection`, n);
  }
}

/**
 * @param {string} text
 * @returns {any}
 */
function parseWorkflow(text) {
  const raw = text.replace(/\r\n/g, '\n').split('\n');
  /** @type {{ind:number, text:string, n:number}[]} */
  const lines = [];
  for (let n = 0; n < raw.length; n++) {
    const l = raw[n];
    if (/^\s*(#.*)?$/.test(l)) continue;
    if (/^ *\t/.test(l)) throw err('tab used for indentation', n);
    lines.push({ ind: l.match(/^ */)[0].length, text: l, n });
  }
  let i = 0;

  /** Read a block scalar starting after line index `i - 1` with header indicator. @param {number} parentInd @param {string} ind */
  function blockScalar(parentInd, ind) {
    const startN = lines[i - 1].n;
    const body = [];
    let base = -1;
    for (let n = startN + 1; n < raw.length; n++) {
      const l = raw[n];
      if (l.trim() === '') { body.push(''); continue; }
      const li = l.match(/^ */)[0].length;
      if (li <= parentInd) break;
      if (base < 0) base = li;
      if (li < base) throw err('block scalar line less indented than its first line', n);
      body.push(l.slice(base));
    }
    while (i < lines.length && lines[i].n <= startN + body.length) i++;
    while (body.length && body[body.length - 1] === '') body.pop();
    const textOut = ind.startsWith('>') ? body.join(' ') : body.join('\n');
    // chomping: "-" strips the final newline, default "clip" keeps one ("+" keep is treated as clip)
    return ind.endsWith('-') || !textOut ? textOut : textOut + '\n';
  }

  /** @param {string} rest @param {number} ind @param {number} n */
  function value(rest, ind, n) {
    rest = uncomment(rest).trim();
    if (/^[|>][-+]?$/.test(rest)) return blockScalar(ind, rest);
    if (rest !== '') return scalar(rest, n);
    if (i < lines.length && lines[i].ind > ind) return block(lines[i].ind);
    if (i < lines.length && lines[i].ind === ind && /^\s*-( |$)/.test(lines[i].text)) return block(ind); // "key:\n- item" at the same indent
    return null;
  }

  /** @param {number} ind @returns {any} */
  function block(ind) {
    const first = lines[i];
    const isSeq = /^\s*-( |$)/.test(first.text);
    /** @type {any} */
    const out = isSeq ? [] : {};
    while (i < lines.length) {
      const { ind: li, text: t, n } = lines[i];
      if (li < ind) break;
      if (li > ind) throw err(`unexpected indentation (${li} spaces; this block is at ${ind})`, n);
      const body = t.slice(li);
      if (isSeq) {
        if (!/^-( |$)/.test(body)) break;
        i++;
        const item = uncomment(body.slice(1)).trim();
        if (item === '') { out.push(i < lines.length && lines[i].ind > ind ? block(lines[i].ind) : null); continue; }
        if (/^[{\["']/.test(item) || !/^[^:]+:(\s|$)/.test(item)) { out.push(scalar(item, n)); continue; }
        // "- key: value" opens a mapping whose further keys sit at the item's content column
        const col = li + 2 + (body.slice(1).match(/^ */)[0].length - 1);
        lines.splice(i, 0, { ind: col, text: ' '.repeat(col) + item, n });
        out.push(block(col));
      } else {
        if (/^-( |$)/.test(body)) throw err('a sequence item where a mapping key was expected', n);
        const m = body.match(/^("(?:\\.|[^"\\])*"|'(?:''|[^'])*'|[^\s:#][^:#]*?)\s*:(?:\s+(.*))?$/) ?? body.match(/^([^:#][^:]*?)\s*:$/);
        if (!m) throw err(`not a "key: value" line: "${body.trim()}"`, n);
        const key = /^["']/.test(m[1]) ? scalar(m[1], n) : m[1].trim();
        if (!key) throw err('empty key', n);
        if (Object.prototype.hasOwnProperty.call(out, key)) throw err(`duplicate key "${key}"`, n);
        i++;
        out[key] = value(m[2] ?? '', li, n);
      }
    }
    return out;
  }

  if (!lines.length) throw new Error('empty workflow');
  if (lines[0].ind !== 0) throw err('the document must start at column 0', lines[0].n);
  const doc = block(0);
  if (i < lines.length) throw err(`unexpected indentation (${lines[i].ind} spaces) — no open block is at that depth`, lines[i].n);
  return doc;
}

const DEPLOY_RUN = [
  /\b(?:vercel|netlify|flyctl|fly|heroku|firebase|wrangler|railway|render|surge|amplify)\b[^\n]*\b(?:deploy|publish|up|release)\b/i,
  /\b(?:kubectl\s+(?:apply|rollout|set\s+image)|helm\s+(?:install|upgrade)|terraform\s+apply|pulumi\s+up|serverless\s+deploy|sls\s+deploy|cdk\s+deploy)\b/i,
  /\b(?:aws|gcloud|az)\b[^\n]*\b(?:deploy|update-service|update-function-code|s3\s+sync)\b/i,
  /\bdocker\s+(?:push|buildx\s+build[^\n]*--push)\b/i,
  /\b(?:npm|pnpm|yarn)\s+publish\b/i,
  /\bgh\s+release\s+create\b/i
];
const DEPLOY_ACTION = /(?:deploy|vercel|netlify|flyctl|fly-|heroku|firebase|wrangler|cloudflare\/pages|aws-actions\/(?:amazon-ecs-deploy|configure-aws-credentials)|google-github-actions\/(?:deploy|auth)|azure\/(?:webapps-deploy|login)|docker\/(?:build-push-action|login-action)|softprops\/action-gh-release|JS-DevTools\/npm-publish)/i;
const isWrite = (/** @type {any} */ v) => v === 'write-all' || (v && typeof v === 'object' && Object.values(v).some((x) => x === 'write'));

for (const f of files) {
  const text = fs.readFileSync(path.join(DIR, f), 'utf8');
  /** @type {any} */
  let doc = null;
  try { doc = parseWorkflow(text); } catch (e) { fails.push(`${f}: not valid workflow YAML (or outside the supported subset) — ${/** @type {Error} */ (e).message}`); }
  if (doc) {
    const on = doc.on ?? doc.true;
    const triggers = typeof on === 'string' ? [on] : Array.isArray(on) ? on : on && typeof on === 'object' ? Object.keys(on) : [];
    if (triggers.includes('pull_request_target')) fails.push(`${f}: pull_request_target trigger (a write token and secrets on fork code) is not allowed`);
    if (doc.permissions === undefined) { /* reported below by the text check */ } else if (isWrite(doc.permissions)) fails.push(`${f}: workflow-level permissions grant write (parsed)`);
    for (const [job, j] of Object.entries(doc.jobs ?? {})) {
      /** @type {any} */
      const J = j;
      if (J?.permissions !== undefined && isWrite(J.permissions) && !(f === 'ci.yml' && job === 'report')) fails.push(`${f}: job "${job}" has write permission (parsed); only ci.yml's "report" may (L79)`);
      const uses = [J?.uses, ...(Array.isArray(J?.steps) ? J.steps.map((/** @type {any} */ st) => st?.uses) : [])].filter((u) => typeof u === 'string');
      for (const u of uses) {
        if (!u.startsWith('./') && !u.startsWith('docker://') && !/@[0-9a-f]{40}$/.test(u)) fails.push(`${f}: job "${job}": action "${u}" is not pinned to a full commit SHA (parsed)`);
        if (DEPLOY_ACTION.test(u)) fails.push(`${f}: job "${job}": action "${u}" deploys or publishes — no deploy runs from CI (CLAUDE.md §12.2)`);
      }
      for (const st of Array.isArray(J?.steps) ? J.steps : []) {
        const run = typeof st?.run === 'string' ? st.run : '';
        for (const re of DEPLOY_RUN) if (re.test(run)) fails.push(`${f}: job "${job}": a run: step deploys or publishes ("${run.match(re)[0]}") — no deploy runs from CI (CLAUDE.md §12.2)`);
      }
    }
  }
  for (const [i, line] of text.split('\n').entries()) {
    const m = line.match(/^\s*-?\s*uses:\s*([^\s#]+)/);
    if (!m || m[1].startsWith('./') || m[1].startsWith('docker://')) continue;
    if (!/@[0-9a-f]{40}$/.test(m[1])) fails.push(`${f}:${i + 1}: action "${m[1]}" is not pinned to a full commit SHA`);
  }
  // the top-level permissions block: everything between "permissions:" at column 0 and the next top-level key
  const top = text.match(/^permissions:\s*\n((?:[ \t]+.*\n)+)/m);
  if (!top) fails.push(`${f}: no workflow-level permissions block (the default token may be broad)`);
  else if (/:\s*write\b/.test(top[1]) || /write-all/.test(top[0])) fails.push(`${f}: workflow-level permissions grant write; grant it on the one job that needs it`);
  if (f === 'ci.yml' && !/npm audit --omit=dev/.test(text)) fails.push(`${f}: the runtime dependency audit step (npm audit --omit=dev) is missing`);
  if (f === 'ci.yml' && !/npm sbom --sbom-format cyclonedx/.test(text)) fails.push(`${f}: the SBOM step (npm sbom --sbom-format cyclonedx) is missing (L73)`);
  if (f === 'ci.yml') {
    // each job's own block: from "  <name>:" at two spaces to the next job (the jobs section only)
    const jobsText = text.slice(text.indexOf('\njobs:\n'));
    const blocks = jobsText.split(/\n(?=  [a-z0-9-]+:\s*\n)/).slice(1);
    for (const b of blocks) {
      const name = b.match(/^  ([a-z0-9-]+):/)?.[1];
      if (name && name !== 'report' && /\n {4,6}[a-z-]+:\s*write\b/.test(b)) fails.push(`${f}: job "${name}" has write permission; only "report" may (L79)`);
    }
    const cfg = fs.readFileSync(path.join(ROOT, 'playwright.config.ts'), 'utf8');
    const projects = [...cfg.matchAll(/name: '([a-z-]+)', use:/g)].map((m) => m[1]);
    const matrix = (text.match(/project: \[([^\]]*)\]/) ?? [null, ''])[1].split(',').map((s) => s.trim()).filter(Boolean);
    for (const p of projects) if (p !== 'chromium' && !matrix.includes(p)) fails.push(`${f}: browser project "${p}" is not in the e2e matrix (L79)`);
    if (!text.includes('--project=chromium')) fails.push(`${f}: the main job no longer runs the chromium project (L79)`);
  }
  if (f === 'ci.yml' && !text.includes('npm audit --audit-level=high')) fails.push(`${f}: the whole-tree audit (npm audit --audit-level=high) is missing (L81: shipped framework code is listed as dev)`);
  if (f === 'ci.yml' && !(text.includes('node tools/alloy-check.mjs') && text.includes('sha256sum -c') && text.includes('gen-alloy.mjs --check'))) fails.push(`${f}: the formal-model step (gen-alloy --check, a SHA-256-pinned Alloy jar, alloy-check) is missing or unpinned (L83)`);
  if (f === 'ci.yml' && !text.includes('node scripts/audit/e2e-skips.mjs')) fails.push(`${f}: the e2e skip gate (node scripts/audit/e2e-skips.mjs) is missing (L77)`);
}

// L124: every run: block must be valid shell. A step that cannot parse fails in a way nobody reads: the CI report gate
// was broken this way from 2 Oct (e3942a1) until 8 Nov — "$'" in a JavaScript replacement STRING means "the text after
// the match", and it spliced a later line into a grep pattern. Each block (GitHub ${{ }} expressions replaced by a
// placeholder) goes through `bash -n`. With no bash on the machine the check says so instead of passing silently.
{
  const { spawnSync } = await import('node:child_process');
  const os = await import('node:os');
  const probe = spawnSync('bash', ['-c', 'true'], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) fails.push('no bash on this machine: the run: block syntax check could not run');
  else for (const wf of files) {
    const lines = fs.readFileSync(path.join(DIR, wf), 'utf8').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(\s*)(?:- )?run:\s*(.*)$/);
      if (!m) continue;
      let body;
      if (/^[|>][-+]?\s*$/.test(m[2])) {
        const ind = ((lines[i + 1] ?? '').match(/^\s*/) ?? [''])[0].length;
        const block = [];
        for (let j = i + 1; j < lines.length && (lines[j].trim() === '' || (lines[j].match(/^\s*/) ?? [''])[0].length >= ind); j++) block.push(lines[j].slice(ind));
        body = block.join('\n');
      } else body = m[2];
      const tmp = path.join(os.tmpdir(), `ci-run-${process.pid}-${wf}-${i}.sh`);
      fs.writeFileSync(tmp, body.replace(/\$\{\{[^}]*\}\}/g, 'X'));
      const r = spawnSync('bash', ['-n', tmp], { encoding: 'utf8' });
      fs.rmSync(tmp, { force: true });
      if (r.status !== 0) fails.push(`${wf}:${i + 1}: this run: block is not valid shell — ${(r.stderr || '').trim().split('\n')[0]}`);
    }
  }
}

if (fails.length) { console.error('FAIL ci-pins\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`PASS ci-pins — ${files.length} workflow file(s): every action pinned to a commit, read-only by default, dependency audit, SBOM and the e2e skip gate present; every run: block parses as shell`);
