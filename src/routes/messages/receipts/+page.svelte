<!-- MS-09 Read receipts, with ST-07 (turning them off asks first). F18: GET and PATCH /api/dm/receipts. On by default and
     two-way (operator, 19 Oct). The switch shows what the server holds; it moves back if the change was not saved. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { ConfirmDialog, Toggle } from '$lib/look/kit/index.js';
  import { loadReceipts, setReceipts, why } from '$lib/talk-client';

  let got = $state<Awaited<ReturnType<typeof loadReceipts>> | null>(null);
  let shown = $state(true); // where the switch stands
  let asking = $state(false), busy = $state(false), said = $state('');
  const saved = $derived(got?.state === 'ok' ? got.on : null);

  async function load() { got = null; got = await loadReceipts(fetch); if (got.state === 'ok') shown = got.on; }
  onMount(() => { void load(); });
  async function save(on: boolean) {
    busy = true; said = '';
    const r = await setReceipts(fetch, on);
    if (r.ok) got = { state: 'ok', on: r.body.on === true };
    // no answer: it may be saved or not, so ask what holds. A switch that shows "off" when it is on would be a lie
    else if (r.reason === 'offline') got = await loadReceipts(fetch);
    shown = saved ?? true; // in one step with `busy`: the switch and what is saved never differ unless he moved it
    busy = false;
    said = r.ok ? `Saved. Read receipts are ${shown ? 'on' : 'off'}.` : `${r.reason === 'offline' ? '' : 'Not saved. '}${why(r.reason)}`;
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
<main class="receipts" data-screen-code="MS-09" data-state={got?.state ?? 'loading'}>
  <h1>Read receipts</h1>
  {#if got?.state === 'ok'}
    <div class="panel"><Toggle bind:checked={shown} disabled={busy} label="Show when I've read messages" detail="It works both ways: you see Read only while you both have it on." /></div>
    <p role="status" class="said">{said}</p>
    <p>Sent means MCSA has your message. Delivered means it reached his phone. Those two always show.</p>
  {:else}<PageState state={got?.state ?? 'loading'} what="your switch" retry={load} />{/if}
  <p><a class="back" href="/messages">Inbox</a></p>
</main>
</LookPage>

<ConfirmDialog bind:open={asking} title="Turn off read receipts?" description="Brothers won't see when you've read their messages. You won't see when they've read yours." confirm="Turn off" cancel="Keep on" onconfirm={() => void save(false)} />

<style>
  .receipts { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 6px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  p { margin: 0; }
  .said { font-weight: 700; }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
