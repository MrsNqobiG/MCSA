<!-- ST-06 Messages and privacy. F19 (22 Dec 2026): GET and PATCH /api/mutes for the counts switch, the men he muted, and links
     to the read receipts (MS-09) and the blocked list (N37). Who sees his mood ring (ST-08) has no setting yet: nobody does. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { Toggle } from '$lib/look/kit/index.js';
  import { notYet } from '$lib/safety-tools.js';
  import { change } from '$lib/blocks-client';
  import { whoHere } from '$lib/message-store';
  import { loadQuiet, notSaved, saveCounts, type Quiet } from '$lib/mutes-client';

  let got = $state<Quiet | null>(null);
  let shown = $state(false); // where the switch stands
  let busy = $state(false), said = $state('');

  async function load() { got = null; got = await loadQuiet(fetch); if (got.state === 'ok') shown = got.counts; }
  onMount(() => { void load(); });
  $effect(() => { if (got?.state === 'ok' && !busy && shown !== got.counts) void counts(shown); });
  async function counts(on: boolean) {
    if (got?.state !== 'ok') return;
    busy = true; said = '';
    const r = await saveCounts(fetch, on);
    if (r.ok) got = { ...got, counts: r.body.counts === true };
    else if (r.reason === 'offline') got = await loadQuiet(fetch); // it may be saved or not: ask what holds
    if (got.state === 'ok') shown = got.counts; // in one step with `busy`: the switch and what is saved never differ unless he moved it
    busy = false;
    said = r.ok ? (shown ? 'Saved. New posts start with their counts shown.' : 'Saved. New posts start with their counts hidden.') : notSaved(r.reason);
  }
  async function unmute(h: string) {
    if (busy || got?.state !== 'ok') return;
    busy = true; said = '';
    const r = await change(fetch, 'mute', await whoHere(fetch), h, false).catch(() => ({ state: 'refused', reason: '' })), ok = r.state === 'done';
    if (ok && got?.state === 'ok') got = { ...got, muted: got.muted.filter((x) => x !== h) };
    busy = false;
    await tick();
    said = ok ? `${h} is not muted any more.` : r.state === 'waits' ? `${notYet(r.reason)} Until then ${h} stays muted.` : notSaved(r.reason);
    if (ok) { await tick(); document.getElementById('muted-h')?.focus(); }
  }
</script>

<svelte:head><title>Messages and privacy · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="priv" data-screen-code="ST-06" data-state={got?.state ?? 'loading'}>
  <h1>Messages and privacy</h1>
  <p role="status" class="said">{said}</p>
  {#if got?.state === 'ok'}
    <div class="panel"><Toggle bind:checked={shown} label="Show my counts on new posts" detail="How many men showed you Respect or Solidarity, and who the last few were. Off, only you see it. You can change it on each post. Replies and crew messages never show it." /></div>
    <a class="lk-btn ghost wide" href="/messages/receipts">Read receipts</a>
    <section><h2>Who can ask to talk</h2>
      <p>A crew mate or your grootman can write to you straight away. Any other man can ask once one of you has replied or reacted to the other, and nothing opens until you say yes. No moderator reads your messages.</p></section>
    <section><h2 id="muted-h" tabindex="-1">Men you muted</h2>
      {#if got.muted.length}
        <ul>{#each got.muted as h (h)}<li><span class="who">{h}</span><button type="button" class="lk-btn ghost sm" disabled={busy} onclick={() => unmute(h)}>Unmute<span class="vh"> {h}</span></button></li>{/each}</ul>
      {:else}<p>Nobody. You can mute a man from his profile or a conversation. He is not told.</p>{/if}</section>
    <a class="lk-btn ghost wide" href="/settings/blocked">Men you blocked</a>
  {:else}<PageState state={got?.state ?? 'loading'} what="your settings" retry={load} />{/if}
  <p><a class="back" href="/?screen=settings">Settings</a></p>
</main>
</LookPage>

<style>
  .priv { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 6px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  p, h2 { margin: 0; }
  section { display: flex; flex-direction: column; gap: 8px; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  li { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); }
  .who { min-width: 0; font-weight: 700; overflow-wrap: anywhere; }
  .said { font-weight: 700; }
  .said:empty { position: absolute; }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
