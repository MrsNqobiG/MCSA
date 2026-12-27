/**
 * L313 — the expert's live stream (server-sent events) behind /expert/stream (operator 20 Nov, "Both": server push
 * while his queue is open, plus one re-check when he comes back).
 *
 * Events, and nothing else: 'hello' {open, latest, entered} (the queue's mark when the stream opened, server clock),
 * 'ticket' {} (a request has started waiting since), 'ping' {} (the queue was checked and nothing new is waiting).
 * Never a ticket id, a source, a tier or a word; nothing is decrypted.
 *
 * No timer per stream: the process's one queue-watch tick (queue-watch.ts) drives every event. Each stream keeps its
 * OWN set of who waited, updated on every tick, so an arrival is seen whoever left meanwhile (L970). Before
 * any 'ticket' event, and otherwise every SESSION_CHECK_EVERY ticks, the session is re-checked; a session that is no
 * longer a verified expert ends the stream and gets no event. A 'ping' goes out only after a successful check, so the
 * page's watchdog covers a dead socket, store or server with one rule. At MAX_STREAMS_PER_SESSION, opening another
 * stream for the same session ends that session's OLDEST stream (a half-open one could otherwise hold the slot).
 */
import { getSession } from './auth';
import { isStaff, needsMfaEnrolment } from './authz';
import { whenStopping } from './shutdown';
import { queueStart, watchQueue, someoneNew, type Waiting } from './queue-watch';

export const MAX_STREAMS_PER_SESSION = 3;
export const SESSION_CHECK_EVERY = 5; // ticks (about 25 s at WATCH_MS = 5 s)
const perSession = new Map<string, (() => void)[]>();
whenStopping(() => { for (const stop of [...perSession.values()].flat()) stop(); }); // F42: the page reconnects by itself

/** The route's own rule, on every re-check: still a verified, MFA-enrolled expert with a live session. */
export async function isStillVerifiedExpert(sessionId: string): Promise<boolean> {
  const s = await getSession(sessionId);
  return isStaff(s, ['expert']) && !needsMfaEnrolment(s);
}

/**
 * Open one expert stream. Callers must have authorised the session already (the route does).
 * @param opts.stillExpert re-checked before any 'ticket' event and every SESSION_CHECK_EVERY ticks; false ends it
 */
export async function openExpertStream(opts: {
  sessionId: string;
  stillExpert: (sessionId: string) => Promise<boolean>;
}): Promise<ReadableStream<Uint8Array>> {
  const enc = new TextEncoder();
  let closed = false;
  let stopWatching: (() => void) | null = null;
  let controllerRef: ReadableStreamDefaultController<Uint8Array> | null = null;
  let seen: Waiting | null = null;
  let ticks = 0;
  let checking = false;

  const stop = () => {
    if (closed) return;
    closed = true;
    stopWatching?.();
    const list = (perSession.get(opts.sessionId) ?? []).filter((f) => f !== stop);
    if (list.length) perSession.set(opts.sessionId, list); else perSession.delete(opts.sessionId);
    try { controllerRef?.close(); } catch { /* already closed */ }
  };
  const send = (event: string, data: unknown) => {
    if (closed || !controllerRef) return;
    try { controllerRef.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)); } catch { stop(); }
  };

  // the cap: the oldest stream of this session goes, never the new one
  const list = perSession.get(opts.sessionId) ?? [];
  while (list.length >= MAX_STREAMS_PER_SESSION) list.shift()?.();
  list.push(stop);
  perSession.set(opts.sessionId, list);

  const onWaiting = (now: Waiting) => {
    if (closed || !seen || checking) return;
    const isNew = someoneNew(seen, now);
    seen = now; // always: one who left is forgotten, so he is new when he comes back
    ticks++;
    const recheck = isNew || ticks % SESSION_CHECK_EVERY === 0;
    if (!recheck) { send('ping', {}); return; }
    checking = true;
    opts.stillExpert(opts.sessionId)
      .then((ok) => { if (!ok) stop(); else send(isNew ? 'ticket' : 'ping', {}); })
      .catch(() => stop())
      .finally(() => { checking = false; });
  };

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      controllerRef = controller;
      try {
        const first = await queueStart();
        if (closed) return;
        seen = first.waiting;
        send('hello', first.mark);
        stopWatching = watchQueue(onWaiting);
      } catch {
        stop(); // the store did not answer: the page shows "paused" and keeps its button
      }
    },
    cancel() { stop(); }
  });
}
