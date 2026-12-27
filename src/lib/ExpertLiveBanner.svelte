<script lang="ts">
  /**
   * L313 — the expert's live banner (operator 20 Nov: "Both"). While /expert is open and visible, one stream
   * (/expert/stream) says when a help request has started waiting (new, or returned after a lapsed claim). He decides
   * when to reload: he may be typing a reason, so the list never reloads itself.
   *
   * The stream's first event, 'hello', carries the queue's mark (how many wait, and the newest time one entered), which
   * is compared with the mark his list was loaded with (one definition, server clock: queue-watch.ts). The server sends
   * a 'ping' only after it has checked the queue, so silence for WATCHDOG_MS means the stream is dead (a sleeping laptop,
   * a dropped network, a server gone): the stream is closed and the page says live updates are paused.
   *
   * Never a polling loop (§9): EventSource's own retry is switched off by closing it on any error; it is reopened only
   * when he comes back (tab visible again, focus, online) to a closed or silent stream. A hidden tab closes its stream.
   * Without JavaScript nothing changes: the "Check for new tickets" button is the whole mechanism, as before.
   * Plain staff voice ⟦COPY-UNREVIEWED⟧. On-screen only: no phone push (§12.3).
   */
  import { onMount } from 'svelte';
  type Mark = { open: number; latest: string | null };
  // noList: the list could not be loaded, so nothing can be said to have come "since" it
  let { mark, noList = false }: { mark: Mark; noList?: boolean } = $props();
  const WATCHDOG_MS = 20_000; // the server pings about every 5 s after each check of the queue
  let waiting = $state(false);
  let isNew = $state(false);
  let paused = $state(false);
  let live = $state(false);
  let es: EventSource | null = null;
  let lastEvent = 0;
  let dog: ReturnType<typeof setTimeout> | null = null;

  function arrived(before: Mark, now: Mark) {
    return now.open > before.open || (!!now.latest && (!before.latest || Date.parse(now.latest) > Date.parse(before.latest)));
  }
  function heard() {
    lastEvent = Date.now();
    paused = false;
    if (dog) clearTimeout(dog);
    dog = setTimeout(() => { close(); live = false; paused = true; }, WATCHDOG_MS); // one-shot: fires only on silence
  }
  function close() {
    if (dog) { clearTimeout(dog); dog = null; }
    es?.close();
    es = null;
  }
  function connect() {
    if (es || document.visibilityState === 'hidden') return; // one connection at most, and none for a hidden tab
    const s = new EventSource('/expert/stream');
    es = s;
    heard(); // a fresh stream: no second reopen on the focus that follows a return, and the watchdog runs from now
    paused = false;
    s.addEventListener('hello', (e) => {
      heard();
      live = true;
      try { if (arrived(mark, JSON.parse((e as MessageEvent).data) as Mark)) waiting = true; } catch { /* a malformed hello changes nothing */ }
    });
    s.addEventListener('ticket', () => { heard(); waiting = isNew = true; });
    s.addEventListener('ping', () => heard());
    s.onerror = () => {
      if (es !== s) return;
      close(); // no automatic retry: that would be a loop
      live = false;
      paused = true;
    };
  }
  /** He came back: reopen only a closed stream, or one that has gone quiet; a live stream has already told him. */
  function back() {
    if (es && Date.now() - lastEvent < WATCHDOG_MS) return;
    close();
    connect();
  }
  onMount(() => {
    const visibility = () => { if (document.visibilityState === 'hidden') { close(); live = false; } else back(); };
    window.addEventListener('focus', back);
    window.addEventListener('online', back);
    document.addEventListener('visibilitychange', visibility);
    connect();
    return () => {
      window.removeEventListener('focus', back);
      window.removeEventListener('online', back);
      document.removeEventListener('visibilitychange', visibility);
      close();
    };
  });
</script>

<!-- both regions are in the page before any text arrives, so a screen reader announces them; an arrival is assertive (H3) -->
<div class="live-banner" data-host="live-banner" data-state={live ? 'live' : paused ? 'paused' : 'connecting'}>
  <p class="line" class:shown={waiting} role="alert" aria-live="assertive">
    {#if waiting}<strong>{!noList ? 'A help request has arrived since this list was loaded.' : isNew ? 'A new help request has arrived.' : 'Help requests are waiting.'}</strong> <a href="/expert" data-sveltekit-reload>Reload the list</a>{/if}
  </p>
  <p class="line" class:shown={paused} role="status" aria-live="polite">
    {#if paused}Live updates are paused. Use "Check for new tickets" to see new requests.{/if}
  </p>
</div>

<style>
  .line { margin: 0; }
  .line.shown { margin: 0.5rem 0; padding: 0.75rem 1rem; border: 2px solid currentColor; border-radius: 8px; }
  .line a { display: inline-block; min-height: 48px; line-height: 48px; }
</style>
