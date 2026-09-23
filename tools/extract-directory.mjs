#!/usr/bin/env node
/**
 * extract-directory.mjs — Block X2 (operator showcase addendum v2.3). Same shape as extract-mockup.mjs.
 *
 * DETERMINISTIC ONLY (operator decision, 22 Sep): no model, no API, no cost, no dependency.
 * Reads config/directory-sources.v0.json → writes CANDIDATE records to docs/extracted/directory/.
 *   · REFUSES to fetch while the source list is not operator-approved (hard stop).
 *   · Never writes to the database. Never invents a field: unresolved = null.
 *   · Keeps the raw source text beside every extracted value.
 *   · Caches pages by content hash; --offline re-parses the cache without touching the network.
 *   · A page that cannot be fetched produces NO record — it is logged, never guessed.
 *   · Re-fetch with a changed hash is reported as directory decay.
 * "confidence" is RULE STRENGTH — an ordinal prior, not a probability, until X4 calibrates it.
 *
 *   node tools/extract-directory.mjs [--offline]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const OUT = path.join(ROOT, 'docs', 'extracted', 'directory');
const CACHE = path.join(OUT, 'cache'); // git-ignored: third-party pages are not ours to republish
const FETCH_TIMEOUT_MS = 15000;
const MAX_BYTES = 2 * 1024 * 1024;

const PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape'];
const LANGUAGES = ['Afrikaans', 'English', 'isiNdebele', 'isiXhosa', 'isiZulu', 'Sepedi', 'Sesotho', 'Setswana', 'siSwati', 'Tshivenda', 'Xitsonga'];
const LANGUAGE_ALIASES = { Zulu: 'isiZulu', Xhosa: 'isiXhosa', Tswana: 'Setswana', Sotho: 'Sesotho' };

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#8211;|&ndash;/g, '–').replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&[a-z]+;/g, ' ');
export function htmlToText(html) {
  return decode(html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<\/(p|div|li|tr|h[1-6]|section|br)>|<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/[ \t\r]+/g, ' ').replace(/\n\s*/g, '\n').trim();
}
const snippet = (text, index, len) => text.slice(Math.max(0, index - 60), index + len + 60).replace(/\s+/g, ' ').trim().slice(0, 400);
const digits = (s) => s.replace(/\D/g, '');
const pretty = (d) => (d.length === 10 ? (/^08[06]/.test(d) ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`) : d.startsWith('27') && d.length === 11 ? `+27 ${d.slice(2, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : d);
const national = (d) => (d.startsWith('27') && d.length === 11 ? '0' + d.slice(2) : d);
const nullField = { value: null, confidence: null, rule: null, raw: null };

/** PURE: one page of HTML → the extracted fields. No network, no clock, no guessing. */
export function parsePage(html) {
  const text = htmlToText(html);
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim();

  // contact numbers: a tel:/wa.me link is strong; a bare SA-shaped number in text is weaker; both = strongest
  const found = new Map(); // national digits → entry
  const add = (d, kind, rule, confidence, raw) => {
    const key = national(d) + '|' + kind;
    const prev = found.get(key);
    if (!prev) found.set(key, { value: pretty(national(d)), kind, confidence, rule, raw });
    else if (prev.rule !== rule && !prev.rule.includes('+')) Object.assign(prev, { confidence: 0.95, rule: prev.rule + '+' + rule });
  };
  for (const m of html.matchAll(/href\s*=\s*["']tel:([^"']+)["']/gi)) { const d = digits(m[1]); if (d.length >= 9 && d.length <= 11) add(d, 'voice', 'tel-link', 0.9, m[0].slice(0, 400)); }
  for (const m of html.matchAll(/href\s*=\s*["']https?:\/\/(?:wa\.me|api\.whatsapp\.com\/send\?phone=)\/?(\d{9,12})/gi)) add(m[1], 'whatsapp', 'wa-link', 0.9, m[0].slice(0, 400));
  for (const m of text.matchAll(/(?<![\d+])(?:\+27[\s-]?\d{2}|0\d{2,3})[\s-]?\d{3}[\s-]?\d{3,4}(?!\d)/g)) { const d = digits(m[0]); if (d.length === 10 || (d.length === 11 && d.startsWith('27'))) add(d, 'voice', 'text-pattern', 0.6, snippet(text, m.index, m[0].length)); }
  const contactNumbers = [...found.values()].sort((a, b) => b.confidence - a.confidence || a.value.localeCompare(b.value));

  const first = (re, make) => { const m = re.exec(text); return m ? make(m) : nullField; };
  const hours =
    first(/\b(?:mon|monday|weekdays)\b[^\n]{0,40}?\d{1,2}(?:[:h]\d{2})?\s?(?:am|pm)?\s?(?:–|-|to)\s?\d{1,2}(?:[:h]\d{2})?\s?(?:am|pm)?/i, (m) => ({ value: m[0].replace(/\s+/g, ' ').trim(), confidence: 0.6, rule: 'day-range+times', raw: snippet(text, m.index, m[0].length) }));
  const hours24 = first(/\b(?:24\s?\/\s?7|24[ -]hours?(?: a day)?)\b/i, (m) => ({ value: '24 hours', confidence: 0.4, rule: '24h-phrase', raw: snippet(text, m.index, m[0].length) }));
  const cost = first(/\b(?:toll[- ]free|free of charge|at no cost|no charge)\b/i, (m) => ({ value: 'free', confidence: 0.5, rule: 'free-phrase', raw: snippet(text, m.index, m[0].length) }));
  const costPrice = first(/\bR\s?\d[\d ,.]*(?:\s?(?:per|\/|a)\s?(?:session|month|hour|consultation))/i, (m) => ({ value: m[0].replace(/\s+/g, ' '), confidence: 0.5, rule: 'rand-price', raw: snippet(text, m.index, m[0].length) }));
  const walk = first(/\b(?:walk[- ]ins?\b|no appointment (?:needed|necessary|required))/i, (m) => ({ value: 'walk-in', confidence: 0.5, rule: 'walk-in-phrase', raw: snippet(text, m.index, m[0].length) }));
  const referral = first(/\b(?:by referral|referral (?:is )?(?:required|needed|only)|referred by)\b/i, (m) => ({ value: 'referral', confidence: 0.5, rule: 'referral-phrase', raw: snippet(text, m.index, m[0].length) }));

  const listed = (names, aliases = {}) => {
    const hits = [];
    for (const n of [...names, ...Object.keys(aliases)]) { const m = new RegExp(`(?<![A-Za-z])${n}(?![A-Za-z])`).exec(text); if (m) hits.push({ name: aliases[n] ?? n, index: m.index, len: n.length }); }
    const uniq = [...new Map(hits.sort((a, b) => a.index - b.index).map((h) => [h.name, h])).values()];
    return uniq;
  };
  const langs = listed(LANGUAGES, LANGUAGE_ALIASES);
  const langCue = langs.length && /(languages?|available in|offered in|we speak)[^\n]{0,80}$/i.test(text.slice(Math.max(0, langs[0].index - 90), langs[0].index));
  const languages = langs.length ? { value: langs.map((l) => l.name).sort(), confidence: langCue ? 0.6 : 0.3, rule: langCue ? 'language-list-with-cue' : 'language-name-mentioned', raw: snippet(text, langs[0].index, langs[0].len) } : nullField;
  const provs = listed(PROVINCES);
  const province = provs.length ? { value: provs.map((p) => p.name).sort(), confidence: provs.length === 1 ? 0.5 : 0.2, rule: provs.length === 1 ? 'single-province-named' : 'several-provinces-named', raw: snippet(text, provs[0].index, provs[0].len) } : nullField;

  return {
    pageTitle: title || null,
    province,
    languages,
    cost: cost.value ? cost : costPrice,
    hours: hours.value ? hours : hours24,
    // both phrases on one page = unresolved, and unresolved is null
    walkInOrReferral: walk.value && referral.value ? nullField : walk.value ? walk : referral,
    contactNumbers
  };
}

async function fetchPage(url) {
  if (!/^https?:\/\//.test(url)) throw new Error('not an http(s) URL');
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), headers: { 'user-agent': 'MCSA-directory-extractor/1 (prototype; one request per source per run)', accept: 'text/html' } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  if (!/html/i.test(res.headers.get('content-type') ?? '')) throw new Error('not HTML');
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_BYTES) throw new Error('page larger than 2 MB');
  return buf.toString('utf8');
}

async function main() {
  const offline = process.argv.includes('--offline');
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'directory-sources.v0.json'), 'utf8'));
  if (!list.approved || !list.approvedBy || !list.approvedOn) {
    console.error('extract-directory REFUSES to run: config/directory-sources.v0.json is not operator-approved (approved / approvedBy / approvedOn). Nothing was fetched.');
    process.exit(3);
  }
  const { extractedRecord } = await import(pathToFileURL(path.join(ROOT, 'src', 'lib', 'directory-schema.js')).href);
  fs.mkdirSync(CACHE, { recursive: true });
  const indexPath = path.join(OUT, 'cache-index.json');
  const index = fs.existsSync(indexPath) ? JSON.parse(fs.readFileSync(indexPath, 'utf8')) : {};
  const records = [], log = [];
  for (const src of list.sources) {
    const cacheFile = path.join(CACHE, src.id + '.html');
    let html = null;
    if (!offline) {
      try {
        html = await fetchPage(src.url);
        const hash = createHash('sha256').update(html).digest('hex');
        const prev = index[src.id];
        if (prev && prev.sha256 !== hash) log.push({ id: src.id, event: 'directory_decay', detail: 'source content changed since last extraction — verified fields need re-checking', previousHash: prev.sha256, previousFetch: prev.fetchedAt });
        if (!prev || prev.sha256 !== hash) { fs.writeFileSync(cacheFile, html); index[src.id] = { url: src.url, sha256: hash, fetchedAt: new Date().toISOString() }; }
        else log.push({ id: src.id, event: 'cache_hit', detail: 'unchanged' });
      } catch (e) {
        log.push({ id: src.id, event: 'fetch_failed', detail: String(e.message ?? e).slice(0, 200) });
        html = null; // fall through to the cache, if any — labelled stale
      }
    }
    if (html === null && index[src.id] && fs.existsSync(cacheFile)) { html = fs.readFileSync(cacheFile, 'utf8'); log.push({ id: src.id, event: 'parsed_from_cache', detail: 'fetched ' + index[src.id].fetchedAt }); }
    if (html === null) { log.push({ id: src.id, event: 'no_record', detail: 'page unavailable and not cached — record absent, nothing guessed' }); continue; }
    records.push(extractedRecord.parse({ id: src.id, organisation: src.organisation, serviceType: src.serviceType ?? null, ...parsePage(html), sourceUrl: src.url, sourceContentHash: index[src.id].sha256, extractedAt: index[src.id].fetchedAt, extractionMethod: 'deterministic-v1', status: 'extracted' }));
  }
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 1) + '\n');
  fs.writeFileSync(path.join(OUT, 'records.json'), JSON.stringify(records, null, 1) + '\n');
  fs.writeFileSync(path.join(OUT, 'fetch-log.json'), JSON.stringify(log, null, 1) + '\n');
  // DV1: observed decay accumulates across runs — the re-verification queue is ordered by it
  const histPath = path.join(OUT, 'decay-history.json');
  const hist = fs.existsSync(histPath) ? JSON.parse(fs.readFileSync(histPath, 'utf8')) : [];
  const runAt = new Date().toISOString();
  for (const l of log) if (l.event === 'directory_decay' || l.event === 'fetch_failed') hist.push({ id: l.id, event: l.event, at: runAt });
  for (const src of list.sources) if (!hist.some((h) => h.id === src.id && h.event === 'first_seen')) hist.push({ id: src.id, event: 'first_seen', at: runAt });
  fs.writeFileSync(histPath, JSON.stringify(hist, null, 1) + '\n');
  console.log(`extract-directory: ${records.length} of ${list.sources.length} sources produced a record; ${log.filter((l) => l.event === 'directory_decay').length} changed since last run. Status of every record: extracted (NOT published).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) await main();
