/**
 * S2 — the unusual-session detector (Amendment 01 §4b; the operator, 10 Nov: "Approve all, incl. S2": it only flags,
 * never acts, never on the crisis path, synthetic staging only). A small HAND-WRITTEN isolation forest (Liu, Ting and
 * Zhou, 2008): no dependency, so no §12.3 question.
 *
 * A SESSION is one account's activity in one clock hour: how many sign-ins, failed sign-ins, help requests read,
 * exports and tripwire touches; how many different kinds; whether it was night in South Africa. System metadata only.
 * The forest isolates sessions with random splits; a session that is isolated in few splits is unusual.
 * Its output is a FLAG for a person, in the same shape as S1's, labelled "learned model, synthetic". It is trained on
 * synthetic days only: nothing here has seen real traffic, and its threshold is a proposal.
 */
import type { Ev, Flag, Rng, WatchCfg } from './types';

export const LABEL = 'learned model, synthetic';
const KINDS = ['login', 'login_failed', 'decrypt', 'export', 'tripwire'];

export type Session = { at: number; key: string; x: number[]; top: string };
type Node = { lo: number[]; hi: number[]; size: number } | { lo: number[]; hi: number[]; d: number; v: number; left: Node; right: Node };
export type Forest = { trees: Node[]; psi: number };

export function sessionsFrom(events: Ev[], cfg: WatchCfg): Session[] {
  const [nightFrom, nightTo] = cfg.iforest.nightHoursUtc;
  const by = new Map<string, { at: number; key: string; c: number[] }>();
  for (const e of events) {
    const k = KINDS.indexOf(e.kind);
    if (k < 0) continue;
    const hour = Math.floor(e.at / 3600e3);
    const id = e.key + '|' + hour;
    let s = by.get(id);
    if (!s) { s = { at: hour * 3600e3, key: e.key, c: [0, 0, 0, 0, 0] }; by.set(id, s); }
    s.c[k]++;
  }
  return [...by.values()].map((s) => {
    const h = new Date(s.at).getUTCHours();
    const night = h >= nightFrom || h < nightTo ? 1 : 0;
    const distinct = s.c.filter((v) => v > 0).length;
    return { at: s.at, key: s.key, x: [...s.c, distinct, night], top: KINDS[s.c.indexOf(Math.max(...s.c))] };
  });
}

const H = (i: number): number => Math.log(i) + 0.5772156649;
/** average path length of an unsuccessful search in a binary tree of n points */
const c = (n: number): number => (n > 2 ? 2 * H(n - 1) - (2 * (n - 1)) / n : n === 2 ? 1 : 0);

// Variant (written down because it differs from the 2008 paper): every node keeps the box its points span, and a
// point outside a node's box is isolated AT that node. Without it, a burst far beyond anything in the sample falls into
// the same leaf as the busiest ordinary hours and scores like them.
function box(points: number[][]): { lo: number[]; hi: number[] } {
  const dims = points[0]?.length ?? 0, lo = new Array<number>(dims).fill(Infinity), hi = new Array<number>(dims).fill(-Infinity);
  for (const p of points) for (let d = 0; d < dims; d++) { if (p[d] < lo[d]) lo[d] = p[d]; if (p[d] > hi[d]) hi[d] = p[d]; }
  return { lo, hi };
}

function build(points: number[][], depth: number, maxDepth: number, rng: Rng): Node {
  const b = box(points);
  if (depth >= maxDepth || points.length <= 1) return { size: points.length, ...b };
  const dims = points[0].length;
  const usable: [number, number, number][] = [];
  for (let d = 0; d < dims; d++) { let lo = Infinity, hi = -Infinity; for (const p of points) { lo = Math.min(lo, p[d]); hi = Math.max(hi, p[d]); } if (hi > lo) usable.push([d, lo, hi]); }
  if (!usable.length) return { size: points.length, ...b };
  const [d, lo, hi] = usable[Math.floor(rng() * usable.length)];
  const v = lo + rng() * (hi - lo);
  return { d, v, ...b, left: build(points.filter((p) => p[d] < v), depth + 1, maxDepth, rng), right: build(points.filter((p) => p[d] >= v), depth + 1, maxDepth, rng) };
}

function pathLength(x: number[], node: Node, depth: number): number {
  if (x.some((v, d) => v < node.lo[d] || v > node.hi[d])) return depth + 1; // outside this node's box
  if ('size' in node) return depth + c(node.size);
  return pathLength(x, x[node.d] < node.v ? node.left : node.right, depth + 1);
}

export function trainForest(sessions: Session[], cfg: WatchCfg, rng: Rng): Forest {
  const psi = Math.min(cfg.iforest.sample, sessions.length);
  const maxDepth = Math.ceil(Math.log2(Math.max(2, psi)));
  const trees: Node[] = [];
  for (let t = 0; t < cfg.iforest.trees; t++) {
    const sample: number[][] = [];
    for (let i = 0; i < psi; i++) sample.push(sessions[Math.floor(rng() * sessions.length)].x);
    trees.push(build(sample, 0, maxDepth, rng));
  }
  return { trees, psi };
}

/** score in (0, 1]: near 1 = isolated at once (unusual); about 0.5 or less = ordinary */
export function score(forest: Forest, x: number[]): number {
  const mean = forest.trees.reduce((a, t) => a + pathLength(x, t, 0), 0) / forest.trees.length;
  return Math.pow(2, -mean / c(forest.psi));
}

/** FLAGS (the S1 shape, method "iforest") for sessions above the threshold. Counts and references only. */
export function scoreSessions(forest: Forest, sessions: Session[], cfg: WatchCfg): Flag[] {
  const out: Flag[] = [];
  for (const s of sessions) {
    const v = score(forest, s.x);
    if (v > cfg.iforest.threshold) out.push({ at: s.at, key: s.key, kind: s.top, method: 'iforest', value: Math.round(v * 100), limit: Math.round(cfg.iforest.threshold * 100) });
  }
  return out.sort((a, b) => a.at - b.at);
}
