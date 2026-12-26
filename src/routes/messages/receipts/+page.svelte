<!-- MS-09 Read receipts, with ST-07 (turning them off asks first). F18: GET and PATCH /api/dm/receipts. On by default and
     two-way (operator, 19 Oct). The switch shows what the server holds; it moves back if the change was not saved.
     G110 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { ConfirmDialog, Toggle } from '$lib/look/kit/index.js';
  import { act, keepSwitch, mark, onlyFor, onPhone, sendWaiting, waitingFor } from '$lib/message-store';
  import { loadReceipts, why } from '$lib/talk-client';

  let got = $state<Awaited<ReturnType<typeof loadReceipts>> | null>(null);
  let shown = $state(true); // where the switch stands
  let asking = $state(false), busy = $state(false), said = $state('');
  const saved = $derived(got?.state === 'ok' ? got.on : null);

  let later = $state(false); // F20: his choice waits on this phone and is shown as not saved yet
  let old = $state(false); // no answer from MCSA: the switch as this phone last knew it
  let run = 0; // a slow load never writes over a change he has made since
  const SAVED = (on: boolean) => `Saved. Read receipts are ${on ? 'on' : 'off'}.`;

  async function load() {
    const nth = ++run, was = later, at = mark();
    let now = await loadReceipts(fetch), left: { on: boolean } | undefined;
    if (nth !== run) return;
    if (now.state === 'error') {
      if (got?.state === 'ok') return;
      const p = await onPhone().catch(() => null), w = p?.waiting.find((x) => x.kind === 'receipts');
      if (nth !== run) return;
      const on = w?.kind === 'receipts' ? w.on : p?.on;
      if (p && typeof on === 'boolean') { got = { state: 'ok', me: p.who, on }; shown = on; later = !!w; old = !w; } else got = now;
      return;
    }
    if (now.state !== 'ok') { if (now.state === 'signed_out') await onlyFor(null).catch(() => {}); got = now; later = old = false; return; }
    const me = now.me, mine = async () => (await waitingFor(me).catch(() => [])).flatMap((w) => (w.kind === 'receipts' ? [w] : []))[0];
    await onlyFor(me, at).catch(() => {});
    const his = await mine();
    if (his) { await sendWaiting(fetch, me, 'receipts').catch(() => null); left = await mine(); if (!left) now = { ...now, on: his.on }; }
    if (nth !== run) return;
    if (!left) await keepSwitch(me, now.on, at).catch(() => {});
    if (nth !== run) return;
    later = !!left; old = false; got = left ? { ...now, on: left.on } : now; shown = got.on;
    if (was && !later) said = SAVED(shown);
  }
  onMount(() => {
    void load();
    const back = () => { if (document.visibilityState === 'visible' && !busy) void load(); };
    window.addEventListener('online', back); document.addEventListener('visibilitychange', back);
    return () => { window.removeEventListener('online', back); document.removeEventListener('visibilitychange', back); };
  });
  async function save(on: boolean) {
    if (got?.state !== 'ok') return;
    busy = true; said = ''; run++;
    const me = got.me, r = await act(fetch, { kind: 'receipts', who: me, at: Date.now(), on });
    if (r.state === 'done' || r.state === 'waits') got = { state: 'ok', me, on };
    else got = await loadReceipts(fetch); // it may be saved or not, so ask what holds: a switch that shows "off" when it is on would be a lie
    later = r.state === 'waits'; old = false;
    shown = saved ?? true; // in one step with `busy`: the switch and what is saved never differ unless he moved it
    busy = false;
    said = r.state === 'done' ? SAVED(on) : r.state === 'waits' ? 'Not saved yet. It goes the next time you open your messages with signal.' : r.state === 'unkept' ? why(r.reason === 'gone' ? 'gone' : 'offline') : `Not saved. ${why(r.reason)}`;
  }
  // he moved the switch: on is saved at once, off asks first (ST-07) and the switch waits where it was
  $effect(() => {
    if (saved === null || busy || shown === saved) return;
    if (shown) void save(true); else { shown = true; asking = true; }
  });
</script>

<svelte:head><title>Read receipts · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="receipts lk-open" data-screen-code="MS-09" data-state={got?.state ?? 'loading'}>
  <h1>Read receipts</h1>
  {#if got?.state === 'ok'}
    {#if later && !said}<p>Your last change is not saved yet. It goes the next time you open your messages with signal.</p>
    {:else if old}<p>MCSA didn't answer. This is the switch as this phone last knew it. You can still change it.</p>{/if}
    <div class="panel"><Toggle bind:checked={shown} label="Show when I've read messages" detail="It works both ways: you see Read only while you both have it on." /></div>
    <p role="status" class="said">{said}</p>
    <p>Sent means MCSA has your message. Delivered means it reached his phone. Those two always show.</p>
  {:else}<PageState state={got?.state ?? 'loading'} what="your switch" retry={() => { got = null; void load(); }} />{/if}
  <p><a class="back" href="/messages">Inbox</a></p>
</main>
</LookPage>

<ConfirmDialog bind:open={asking} title="Turn off read receipts?" description="Brothers won't see when you've read their messages. You won't see when they've read yours." confirm="Turn off" cancel="Keep on" onconfirm={() => void save(false)} />

<style>
  .receipts { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 6px 0; border: 1px solid var(--lk-hair); border-width: 1px 0; }
  p { margin: 0; }
  .said { font-weight: 700; }
  .back { display: inline-flex; align-items: center; min-height: 48px; min-width: 48px; }
</style>
