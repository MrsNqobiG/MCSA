/**
 * O4 (operator, 21 Nov): ONE sync manager over every queued item — the state machine, with nothing wired in yet (loop 1).
 * Clock, timers and the network are injected, so it is tested whole without IndexedDB or fetch
 * (tests/unit/sync-manager.test.ts). Loops 2 and 3 put consent moves, check-ins and then the help request on it.
 *
 * States: 'waiting' → 'sending' → 'sent' | 'failed' (a definite refusal from OUR server) | 'waiting' (try again).
 * Order: help requests, then consent moves, then check-ins (offline-queue.js PRIORITY, canonical 7 Nov). A consent move
 * that must wait holds the check-ins behind it (a check-in is refused without the consent it needs); nothing ever holds
 * a help request, and a help request that must try again holds nothing.
 * Retries: a BOUNDED schedule (backoffMs), then nothing until the app opens or the browser says it is online (drain()):
 * never a loop (§9). One drain at a time. cancelAll() (log-out, wipe) stops every timer and forgets every item.
 * Sent and failed live in memory only: the device-storage policy purges a kept item once the server has answered.
 */
import { PRIORITY } from './offline-queue.js';

/** @typedef {{ key: string, path: string, body?: unknown }} SyncItem */
/** @typedef {'waiting' | 'sending' | 'sent' | 'failed'} SyncState */
/** @typedef {'sent' | 'retry' | 'refused' | 'gone'} SyncAnswer gone: it is off the phone, and this page did not send it: no more tries, and no line */

const CONSENT = '/api/consent';
const CHECKIN = '/api/checkin';

/** @param {string} path */
const rank = (path) => (Object.prototype.hasOwnProperty.call(PRIORITY, path) ? /** @type {Record<string, number>} */ (PRIORITY)[path] : Number.MAX_SAFE_INTEGER);

/**
 * @param {{
 *   send: (item: SyncItem) => Promise<SyncAnswer>,
 *   now: () => number,
 *   schedule: (fn: () => void, ms: number) => () => void,
 *   backoffMs: number[],
 * }} deps
 */
export function createSyncManager(deps) {
  /** @type {Map<string, { item: SyncItem, state: SyncState, attempts: number, order: number, cancel: (() => void) | null }>} */
  const entries = new Map();
  /** @type {Set<(states: Record<string, SyncState>) => void>} */
  const listeners = new Set();
  let added = 0;
  /** @type {Promise<void> | null} */
  let running = null;

  const states = () => Object.fromEntries([...entries].map(([k, e]) => [k, e.state]));
  const notify = () => { const s = states(); for (const fn of [...listeners]) { try { fn(s); } catch { /* one listener never stops another */ } } };

  /** @param {{ attempts: number, cancel: (() => void) | null }} e */
  function plan(e) {
    const wait = deps.backoffMs[e.attempts - 1];
    e.cancel = wait === undefined ? null : deps.schedule(() => { e.cancel = null; void drain(); }, wait);
  }

  async function run() {
    const queue = [...entries.values()]
      .filter((e) => e.state === 'waiting')
      .sort((a, b) => rank(a.item.path) - rank(b.item.path) || a.order - b.order);
    let consentWaiting = false;
    for (const e of queue) {
      if (!entries.has(e.item.key) || e.state !== 'waiting') continue; // cancelled or settled meanwhile
      if (e.item.path === CHECKIN && consentWaiting) continue; // never before the consent it needs
      e.cancel?.(); e.cancel = null;
      e.state = 'sending'; notify();
      /** @type {SyncAnswer} */
      let answer;
      try { answer = await deps.send(e.item); } catch { answer = 'retry'; }
      if (!entries.has(e.item.key)) continue; // cancelled while sending: forget it
      if (answer === 'gone') entries.delete(e.item.key);
      else if (answer === 'sent') e.state = 'sent';
      else if (answer === 'refused') e.state = 'failed';
      else {
        e.state = 'waiting';
        e.attempts++;
        plan(e);
        if (e.item.path === CONSENT) consentWaiting = true;
      }
      notify();
    }
  }

  /** Send everything that is waiting, in order. One at a time: a second call while one runs joins it. */
  function drain() {
    if (!running) running = run().finally(() => { running = null; });
    return running;
  }

  return {
    /** @param {SyncItem} item a new item, 'waiting'; adding a key again changes nothing @param {boolean} [tried] L942: our server answered and could not take it. No signal will come back to start a send, so the schedule starts here */
    add(item, tried = false) {
      if (entries.has(item.key)) return;
      const e = { item, state: /** @type {SyncState} */ ('waiting'), attempts: tried ? 1 : 0, order: added++, cancel: null };
      entries.set(item.key, e);
      if (tried) plan(e);
      notify();
    },
    drain,
    /** Resolves when no drain is running. */
    idle: () => running ?? Promise.resolve(),
    states,
    /** @param {(states: Record<string, SyncState>) => void} fn @returns {() => void} */
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    /** Forget items that are settled (sent or failed), once the page has said so: a line never reads as current when it is old. */
    clearSettled() {
      let changed = false;
      for (const [k, e] of entries) if (e.state === 'sent' || e.state === 'failed') { entries.delete(k); changed = true; }
      if (changed) notify();
    },
    /** L942: items of this kind were taken off the phone unsent: no more tries, and never "sent". @param {string} path */
    forget(path) {
      for (const [k, e] of entries) if (e.item.path === path) { e.cancel?.(); entries.delete(k); }
      notify();
    },
    /** Log-out, deletion, wipe: every timer stopped, every item forgotten. */
    cancelAll() {
      for (const e of entries.values()) e.cancel?.();
      entries.clear();
      notify();
    }
  };
}
