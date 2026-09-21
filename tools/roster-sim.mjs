#!/usr/bin/env node
/**
 * roster-sim.mjs — Block R (operator showcase addendum v2.3).
 *
 * A SIMULATION ON ENTIRELY SYNTHETIC INPUT (config/roster-sim.v0.json). It proposes an on-call
 * roster and measures it against a naive round-robin on identical seeded arrivals.
 *
 * It is INERT: it opens no database connection, nothing under src/ reads its output, and the
 * output carries status "PROPOSED — not loaded". Nothing here changes a tier, a queue position,
 * or any decision about a person. It optimises time-to-human and nothing behavioural.
 *
 * Solver: greedy marginal-gain assignment + move local search. That is a HEURISTIC — no
 * optimality guarantee. The report states a lower bound from the relaxed problem and the gap.
 *
 * Deterministic: seeded PRNG, no clock, no network. Run it twice, get byte-identical files.
 *   node tools/roster-sim.mjs [--out <dir>]      (default: docs/demo)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const outArg = process.argv.indexOf('--out');
const OUT = outArg > -1 ? path.resolve(process.argv[outArg + 1]) : path.join(ROOT, 'docs', 'demo');
const cfgRaw = fs.readFileSync(path.join(ROOT, 'config', 'roster-sim.v0.json'), 'utf8');
const cfg = JSON.parse(cfgRaw);
const triage = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'triage.v0.json'), 'utf8'));
const TAU = triage.tier1TimeoutSeconds; // clinician-unsigned; read, never retyped
if (!Number.isFinite(TAU)) { console.error('roster-sim: tier1TimeoutSeconds missing from config/triage.v0.json'); process.exit(2); }
const D = cfg.fallback.backupDelaySeconds;
const SESSION = cfg.sessionMinutes * 60;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SLOTS = 168;
const E = cfg.experts;
const LANGS = cfg.languages;
const MIX = LANGS.map((l) => cfg.arrivals.languageMix[l] ?? 0);

// ---- the problem ----
const slotOf = (day, hour) => day * 24 + hour;
const lambda = Array.from({ length: SLOTS }, (_, s) => cfg.arrivals.basePerHour * cfg.arrivals.hourMultiplier[s % 24] * cfg.arrivals.dayMultiplier[Math.floor(s / 24)]);
const LAMBDA_TOTAL = lambda.reduce((a, b) => a + b, 0);
const inOutage = (e, s) => cfg.outages.some((o) => o.province === e.province && o.day === Math.floor(s / 24) && s % 24 >= o.from && s % 24 < o.to);
const inWindow = (e, s) => e.availability.some((w) => w.days.includes(Math.floor(s / 24)) && s % 24 >= w.from && s % 24 < w.to);
const avail = E.map((e) => Array.from({ length: SLOTS }, (_, s) => inWindow(e, s) && !inOutage(e, s)));
const speaks = E.map((e) => LANGS.map((l) => e.languages.includes(l)));
const rate = E.map((e) => 1 / e.meanResponseSeconds);

/** Expected seconds to a human for one arrival, given the summed claim rate R of compatible on-call experts. */
const W = (R) => (R > 0 ? (1 - Math.exp(-R * TAU)) / R + Math.exp(-R * TAU) * D : TAU + D);
/** Expected seconds to a human in a slot, for the set of on-call expert indexes. */
function slotWait(set) {
  let w = 0;
  for (let l = 0; l < LANGS.length; l++) {
    let R = 0;
    for (const i of set) if (speaks[i][l]) R += rate[i];
    w += MIX[l] * W(R);
  }
  return w;
}
const objective = (roster) => roster.reduce((a, set, s) => a + lambda[s] * slotWait(set), 0) / LAMBDA_TOTAL;

// ---- rosters ----
function naiveRoster() {
  // chronological round-robin: one primary per slot, the next expert in rotation who is available and under cap
  const roster = Array.from({ length: SLOTS }, () => []);
  const hours = E.map(() => 0);
  let ptr = 0;
  for (let s = 0; s < SLOTS; s++) {
    for (let k = 0; k < E.length; k++) {
      const i = (ptr + k) % E.length;
      if (avail[i][s] && hours[i] < E[i].maxHoursPerWeek) { roster[s].push(i); hours[i]++; ptr = i + 1; break; }
    }
  }
  return { roster, hours };
}

function optimisedRoster() {
  const roster = Array.from({ length: SLOTS }, () => []);
  const hours = E.map(() => 0);
  const cur = roster.map((set) => slotWait(set));
  let greedySteps = 0;
  for (;;) { // greedy: the single (expert, slot) hour with the largest arrival-weighted reduction
    let best = null;
    for (let i = 0; i < E.length; i++) {
      if (hours[i] >= E[i].maxHoursPerWeek) continue;
      for (let s = 0; s < SLOTS; s++) {
        if (!avail[i][s] || roster[s].includes(i)) continue;
        const gain = lambda[s] * (cur[s] - slotWait([...roster[s], i]));
        if (gain > 1e-12 && (!best || gain > best.gain + 1e-12)) best = { i, s, gain };
      }
    }
    if (!best) break;
    roster[best.s].push(best.i); hours[best.i]++; cur[best.s] = slotWait(roster[best.s]); greedySteps++;
  }
  let moves = 0;
  for (;;) { // local search: move one of an expert's hours to a slot where it is worth more
    let best = null;
    for (let i = 0; i < E.length; i++) for (let a = 0; a < SLOTS; a++) {
      if (!roster[a].includes(i)) continue;
      const loss = lambda[a] * (slotWait(roster[a].filter((x) => x !== i)) - cur[a]);
      for (let b = 0; b < SLOTS; b++) {
        if (!avail[i][b] || roster[b].includes(i)) continue;
        const delta = lambda[b] * (cur[b] - slotWait([...roster[b], i])) - loss;
        if (delta > 1e-9 && (!best || delta > best.delta + 1e-12)) best = { i, a, b, delta };
      }
    }
    if (!best) break;
    roster[best.a] = roster[best.a].filter((x) => x !== best.i); roster[best.b].push(best.i);
    cur[best.a] = slotWait(roster[best.a]); cur[best.b] = slotWait(roster[best.b]); moves++;
  }
  for (const set of roster) set.sort((x, y) => x - y);
  return { roster, hours, greedySteps, moves };
}

/** Relaxed problem: hour caps ignored — every available expert is on call in every slot. Adding an
 *  expert never raises W, so this is a true lower bound on any roster's objective. It is LOOSE. */
const relaxedRoster = () => Array.from({ length: SLOTS }, (_, s) => E.map((_, i) => i).filter((i) => avail[i][s]));

/** Mandatory backup: one available expert per slot who is not a primary there, within his backup-hours cap. */
function assignBackups(roster) {
  const used = E.map(() => 0);
  const backup = Array(SLOTS).fill(null);
  const order = Array.from({ length: SLOTS }, (_, s) => s).sort((a, b) => lambda[b] - lambda[a] || a - b); // busiest slots first
  for (const s of order) {
    let pick = null;
    for (let i = 0; i < E.length; i++) {
      if (!avail[i][s] || roster[s].includes(i) || used[i] >= E[i].backupHoursPerWeek) continue;
      if (pick === null || E[i].backupHoursPerWeek - used[i] > E[pick].backupHoursPerWeek - used[pick]) pick = i;
    }
    if (pick !== null) { backup[s] = pick; used[pick]++; }
  }
  return { backup, used };
}

// ---- seeded simulation on IDENTICAL arrivals (common random numbers) ----
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function makeArrivals() {
  const rnd = mulberry32(cfg.seed);
  const arrivals = [];
  for (let w = 0; w < cfg.simulatedWeeks; w++) for (let s = 0; s < SLOTS; s++) {
    let n = 0; // Poisson(lambda[s]) by Knuth's method
    for (let p = rnd(), L = Math.exp(-lambda[s]); p > L; p *= rnd()) n++;
    for (let k = 0; k < n; k++) {
      const t = (w * SLOTS + s) * 3600 + rnd() * 3600;
      let u = rnd(), lang = LANGS.length - 1;
      for (let l = 0, acc = 0; l < LANGS.length; l++) { acc += MIX[l]; if (u < acc) { lang = l; break; } }
      arrivals.push({ t, s, lang, draws: E.map((e) => -e.meanResponseSeconds * Math.log(1 - rnd())) }); // one response draw per expert, reused for every roster
    }
  }
  return arrivals.sort((a, b) => a.t - b.t);
}
function simulate(roster, arrivals) {
  const busyUntil = E.map(() => 0);
  const times = [], perLang = LANGS.map(() => []);
  let fallbacks = 0, noneOnCall = 0, allBusy = 0;
  for (const a of arrivals) {
    const compatible = roster[a.s].filter((i) => speaks[i][a.lang]);
    const free = compatible.filter((i) => busyUntil[i] <= a.t);
    let win = null;
    for (const i of free) if (win === null || a.draws[i] < a.draws[win]) win = i;
    let tth;
    if (win !== null && a.draws[win] <= TAU) { tth = a.draws[win]; busyUntil[win] = a.t + tth + SESSION; }
    else { tth = TAU + D; fallbacks++; if (!compatible.length) noneOnCall++; else if (!free.length) allBusy++; }
    times.push(tth); perLang[a.lang].push(tth);
  }
  return { ...stats(times), fallbacks, noneOnCall, allBusy, perLang: perLang.map(stats) };
}
function stats(xs) {
  const v = [...xs].sort((a, b) => a - b), n = v.length;
  if (!n) return { n: 0 };
  const at = (p) => v[Math.min(n - 1, Math.floor(p * n))];
  return { n, mean: v.reduce((a, b) => a + b, 0) / n, median: at(0.5), p95: at(0.95), max: v[n - 1] };
}

// ---- run ----
const naive = naiveRoster();
const opt = optimisedRoster();
const relaxed = relaxedRoster();
const objNaive = objective(naive.roster), objOpt = objective(opt.roster), objLB = objective(relaxed);
const arrivals = makeArrivals();
const simNaive = simulate(naive.roster, arrivals), simOpt = simulate(opt.roster, arrivals), simRelaxed = simulate(relaxed, arrivals);
const bkNaive = assignBackups(naive.roster), bkOpt = assignBackups(opt.roster);

const slotName = (s) => `${DAYS[Math.floor(s / 24)]} ${String(s % 24).padStart(2, '0')}:00`;
const waits = (roster) => roster.map((set) => slotWait(set));
const wN = waits(naive.roster), wO = waits(opt.roster);
const uncovered = (roster) => roster.filter((set) => !set.length).length;
const worst = (w) => { let m = 0; for (let s = 1; s < SLOTS; s++) if (w[s] > w[m] + 1e-9 || (Math.abs(w[s] - w[m]) <= 1e-9 && lambda[s] > lambda[m])) m = s; return m; };
const worse = Array.from({ length: SLOTS }, (_, s) => s).filter((s) => wO[s] > wN[s] + 1e-6).sort((a, b) => lambda[b] * (wO[b] - wN[b]) - lambda[a] * (wO[a] - wN[a]) || a - b);
const nobodyAvailable = Array.from({ length: SLOTS }, (_, s) => s).filter((s) => !relaxed[s].length);
const langGaps = LANGS.map((_, l) => Array.from({ length: SLOTS }, (_, s) => s).filter((s) => !relaxed[s].some((i) => speaks[i][l])).length);
const outageHits = cfg.outages.map((o) => ({ ...o, removed: E.filter((e) => e.province === o.province && Array.from({ length: o.to - o.from }, (_, k) => slotOf(o.day, o.from + k)).some((s) => inWindow(e, s))).map((e) => e.id) }));
const oneProvince = (roster) => roster.filter((set) => set.length && new Set(set.map((i) => E[i].province)).size === 1).length;
const twoProvincesPossible = relaxed.filter((set) => new Set(set.map((i) => E[i].province)).size >= 2).length;
const capBinding = E.filter((e, i) => opt.hours[i] >= e.maxHoursPerWeek).map((e) => e.id);
const capSlack = E.filter((e, i) => opt.hours[i] < e.maxHoursPerWeek).map((e, _, __) => `${e.id} (${opt.hours[E.indexOf(e)]} of ${e.maxHoursPerWeek})`);

const worseLangs = LANGS.filter((_, k) => simOpt.perLang[k].n >= 30 && simOpt.perLang[k].mean > simNaive.perLang[k].mean + 1e-9);

// ---- outputs ----
const f1 = (x) => x.toFixed(1);
const inputHash = createHash('sha256').update(cfgRaw).digest('hex').slice(0, 16);
const simRow = (name, r) => `| ${name} | ${r.n} | ${f1(r.mean)} s | ${f1(r.median)} s | ${f1(r.p95)} s | ${f1(r.max)} s | ${r.fallbacks} of ${r.n} | ${r.noneOnCall} of ${r.n} | ${r.allBusy} of ${r.n} |`;
const langCell = (r) => (r.n === 0 ? '0 arrivals' : r.n < 30 ? `${r.n} arrivals — too few for a mean` : `${f1(r.mean)} s (n = ${r.n})`);

const md = `# Roster optimisation — simulation report

**Everything in this report is synthetic.** The experts, the arrival pattern, the response times and the outage windows are invented inputs (\`config/roster-sim.v0.json\`, which states its own provenance). The outage windows are **not** a load-shedding schedule; none was fabricated or fetched. These figures are properties of that invented input. **They say nothing about a real service.**

Input \`config/roster-sim.v0.json\` sha256 \`${inputHash}…\` · seed \`${cfg.seed}\` · Tier-1 timeout ${TAU} s read from \`config/triage.v0.json\` (clinician-unsigned) · synthetic backup delay ${D} s. Reproduce: \`node tools/roster-sim.mjs\` — deterministic, byte-identical on every run; every figure below is computed or simulated by that command, none is estimated.

**This is not machine learning, and it is a heuristic.** Greedy marginal-gain assignment followed by a move local search. It carries no optimality guarantee. No model reads user content, and no model output affects any decision about a person. The output is a *proposal* (\`docs/demo/roster-proposed.json\`, status "PROPOSED — not loaded"): nothing in the app reads it, and the tool opens no database connection.

## The problem

- **Objective:** minimise the expected time-to-human for a Tier-1 broadcast — arrival-weighted over the 168 hour-slots of a week. Nothing behavioural (engagement, retention, time-in-app) is measured or optimised.
- **Model of a slot:** first-to-claim, so the wait is the minimum of the on-call experts' (exponential, synthetic) response times, counting only experts who speak the man's language. No compatible expert on call, or no claim inside the ${TAU} s timeout → time-to-human = ${TAU} s + ${D} s backup delay.
- **Constraints:** availability windows; outage windows (an expert in an affected province is off for those hours); per-expert weekly hour cap; a mandatory backup per slot who is not a primary there, within a separate backup-hours cap. One session at a time per expert (${cfg.sessionMinutes} min) is enforced **in the simulation only** — the optimiser's objective ignores busy experts, which is one reason simulated figures are worse than computed ones.
- **Supply vs demand:** ${E.length} synthetic experts with ${E.reduce((a, e) => a + e.maxHoursPerWeek, 0)} primary hours a week between them, for 168 slots. The week cannot be fully covered by any roster.
- **Baseline:** naive chronological round-robin — one primary per slot, next expert in rotation who is available and under his cap.

## Computed objective (expected seconds to a human, per Tier-1 broadcast)

| Roster | Expected time-to-human | Slots with nobody on call | Worst slot |
|---|---|---|---|
| Naive round-robin | ${f1(objNaive)} s | ${uncovered(naive.roster)} of 168 | ${slotName(worst(wN))} — ${f1(wN[worst(wN)])} s |
| Optimised (heuristic) | ${f1(objOpt)} s | ${uncovered(opt.roster)} of 168 | ${slotName(worst(wO))} — ${f1(wO[worst(wO)])} s |
| Lower bound (relaxed: hour caps ignored, everyone available is on call) | ${f1(objLB)} s | ${nobodyAvailable.length} of 168 | — |

- Optimised vs naive: **${f1(objNaive - objOpt)} s lower** (${f1(objNaive)} → ${f1(objOpt)}).
- **Gap to the lower bound: ${f1(objOpt - objLB)} s.** The bound is loose — it lets every expert work every available hour (${relaxed.reduce((a, set) => a + set.length, 0)} expert-hours against a real cap of ${E.reduce((a, e) => a + e.maxHoursPerWeek, 0)}) — so the gap overstates how far the heuristic is from the true optimum, by an amount this tool cannot state. No exact solver was run.
- Solver effort: ${opt.greedySteps} greedy assignments, ${opt.moves} improving local-search moves.
- **The worst case did not improve.** Both rosters leave slots at the full ${TAU + D} s, because ${E.reduce((a, e) => a + e.maxHoursPerWeek, 0)} capped hours cannot cover 168 slots${nobodyAvailable.length ? ` (and ${nobodyAvailable.length} slots have no available expert at all)` : ''}. The optimised roster in fact leaves **more** slots bare than naive (${uncovered(opt.roster)} vs ${uncovered(naive.roster)}): it doubles up on busy hours instead. An arrival-weighted objective spends hours where arrivals are, and leaves quiet hours bare. Whether a quiet-hour man should wait longer so that a busy-hour man waits less is **not an engineering decision** — it is listed for the operator and clinician.

## Simulated on identical seeded arrivals

${cfg.simulatedWeeks} synthetic weeks, ${arrivals.length} synthetic Tier-1 arrivals, the same arrivals and the same per-expert response draws replayed against each roster.

| Roster | n | Mean | Median | 95th pct | Max | Fell to backup | …because nobody compatible was on call | …because all compatible were busy |
|---|---|---|---|---|---|---|---|---|
${simRow('Naive round-robin', simNaive)}
${simRow('Optimised (heuristic)', simOpt)}
${simRow('Relaxed (not a feasible roster)', simRelaxed)}

Mean time-to-human by the man's language:

| Language | Naive | Optimised |
|---|---|---|
${LANGS.map((l, k) => `| ${l} | ${langCell(simNaive.perLang[k])} | ${langCell(simOpt.perLang[k])} |`).join('\n')}

${worseLangs.length ? `**The optimised roster is worse for ${worseLangs.join(', ')}.** The objective weights languages by their share of synthetic arrivals and pays for the gain elsewhere with hours that previously served those men. The overall mean improves; theirs does not. This is reported, not tuned away.` : 'No language group has a worse simulated mean under the optimised roster.'}

## Binding constraints (optimised roster)

- **Hour caps fully used:** ${capBinding.length} of ${E.length} experts (${capBinding.join(', ') || 'none'}).${capSlack.length ? ` With slack: ${capSlack.join(', ')} — their remaining hours fall only in slots where adding them gains nothing or they are unavailable.` : ''}
- **Availability:** ${nobodyAvailable.length} of 168 slots have no available expert under any roster${nobodyAvailable.length ? ` (${nobodyAvailable.slice(0, 6).map(slotName).join(', ')}${nobodyAvailable.length > 6 ? ', …' : ''})` : ''}.
- **Language cover no roster could provide** (slots with no available speaker): ${LANGS.map((l, k) => `${l} ${langGaps[k]} of 168`).join(' · ')}.
- **Outage windows:** ${outageHits.map((o) => `${o.province} ${DAYS[o.day]} ${o.from}:00–${o.to}:00 removes ${o.removed.join(', ') || 'nobody who was available'}`).join(' · ')}.
- **Mandatory backup:** unfilled in ${bkOpt.backup.filter((b) => b === null).length} of 168 slots (naive: ${bkNaive.backup.filter((b) => b === null).length} of 168). The backup rule cannot be met across the week with this synthetic pool; the proposal marks those slots \`"backup": null\` rather than hiding them.
- **Province spread** is *reported, not enforced*: ${oneProvince(opt.roster)} of ${168 - uncovered(opt.roster)} covered slots have every primary in one province (naive: ${oneProvince(naive.roster)} of ${168 - uncovered(naive.roster)}), so one outage there empties the slot. Only ${twoProvincesPossible} of 168 slots have experts from two provinces available at all, which is why it is not a hard constraint here.

## Where the optimised roster does worse than naive

${worse.length ? `In **${worse.length} of 168 slots** the optimised roster's expected wait is longer than the naive one's — it took hours away from them. The largest, by arrival-weighted cost:

| Slot | Synthetic arrivals / hour | Naive | Optimised |
|---|---|---|---|
${worse.slice(0, 8).map((s) => `| ${slotName(s)} | ${lambda[s].toFixed(3)} | ${f1(wN[s])} s | ${f1(wO[s])} s |`).join('\n')}` : 'In no slot is the optimised roster\'s expected wait longer than the naive one\'s.'}

## Limits

- Synthetic input throughout; exponential response times and Poisson arrivals are modelling conveniences, not observations.
- Heuristic solver; the only optimality statement is the (loose) gap above.
- The objective treats "a human who speaks his language" as the finish line. A claim by an expert who does not share his language is counted as not reaching him — a deliberately strict assumption, unreviewed by a clinician.
- Backup experts are assumed always reachable after the synthetic ${D} s delay, and never busy.
- The real on-call roster is demo-configured (CLAUDE.md Appendix #11). Using anything like this for a real roster needs real availability, measured arrivals, and an operations owner — and the fairness question above answered by people, not by this tool.
`;

const proposed = {
  status: 'PROPOSED — not loaded',
  note: 'Synthetic simulation output. Nothing in the app reads this file; loading a roster is a human operations task. Expert ids are synthetic.',
  input: { file: 'config/roster-sim.v0.json', sha256_16: inputHash, seed: cfg.seed },
  solver: 'greedy marginal-gain + move local search (heuristic, no optimality guarantee)',
  objectiveSeconds: { naive: +objNaive.toFixed(3), proposed: +objOpt.toFixed(3), relaxedLowerBound: +objLB.toFixed(3) },
  hoursUsed: Object.fromEntries(E.map((e, i) => [e.id, { primary: opt.hours[i], primaryCap: e.maxHoursPerWeek, backup: bkOpt.used[i], backupCap: e.backupHoursPerWeek }])),
  week: Object.fromEntries(DAYS.map((d, di) => [d, Array.from({ length: 24 }, (_, h) => ({ hour: h, primary: opt.roster[slotOf(di, h)].map((i) => E[i].id), backup: bkOpt.backup[slotOf(di, h)] === null ? null : E[bkOpt.backup[slotOf(di, h)]].id }))]))
};

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'roster-optimisation.md'), md);
fs.writeFileSync(path.join(OUT, 'roster-proposed.json'), JSON.stringify(proposed, null, 1) + '\n');
console.log(`roster-sim: naive ${f1(objNaive)} s → proposed ${f1(objOpt)} s (lower bound ${f1(objLB)} s); simulated n=${arrivals.length}: ${f1(simNaive.mean)} s → ${f1(simOpt.mean)} s. Wrote ${path.relative(ROOT, OUT) || OUT}`);
