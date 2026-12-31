<!-- ST-18 (F155) Who can see my details. Never shows the words themselves: the phone may be in other hands. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import Waiting from '$lib/look/Waiting.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';

  type Copy = { id: string; expertHandle: string; since: string; canOpen: boolean };
  let view = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading');
  type Ask = { id: string; bookingId: string; by: string; why: string; at: string; ranOut: boolean };
  let asks = $state<Ask[]>([]), off = $state<string | null>(null), words = $state('');
  let list = $state<Copy[]>([]), said = $state(''), asking = $state<string | null>(null), busy = $state(false), waiting = $state<Waiting>();

  async function load() {
    if (view !== 'ok') view = 'loading';
    try {
      const r = await fetch('/api/share-details', { signal: AbortSignal.timeout(12_000) });
      if (r.status === 401) { view = 'signed_out'; return; }
      const d = await r.json();
      if (d.ok !== true) throw new Error();
      list = d.shared; asks = d.asks; view = 'ok';
    } catch { view = 'error'; }
  }
  const MOST = 120; // config/share-details.v0.json, ask.maxWords
  onMount(load);
  const say = async (words: string) => { said = ''; await tick(); said = words; };
  async function ask(id: string) { asking = id; await tick(); document.getElementById('stop-q')?.focus(); }
  async function feels(id: string) { off = id; words = ''; await tick(); document.getElementById('off-q')?.focus(); }
  /** F445: his no, or "something feels off". Yes goes through the sharing page, with its own yes. */
  async function answer(a: Ask, how: 'no' | 'off') {
    if (busy) return;
    busy = true;
    try {
      await waiting?.fresh(`details:${a.id}`);
      const r = await fetch('/api/share-details/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: a.id, say: how, ...(how === 'off' && words.trim() ? { words } : {}) }), signal: AbortSignal.timeout(12_000) });
      if (r.status === 401) { view = 'signed_out'; return; }
      const d = await r.json();
      if (d.ok !== true && d.reason !== 'none') throw new Error();
      asks = asks.filter((x) => x.id !== a.id); off = null; words = '';
      await say(d.ok !== true ? 'You answered this one already.' : how === 'no' ? `Nothing is shared. ${a.by} isn't told that you said no. Your booking stays the same.` : `Nothing is shared. A moderator will read it. ${a.by} isn't told that you said something feels off.`);
      document.getElementById('details-h')?.focus();
    } catch { if (await waiting?.keepCall('your answer about your name and area', `details:${a.id}`, '/api/share-details/ask', { id: a.id, say: how, ...(how === 'off' && words.trim() ? { words } : {}) }, { fine: 'none' })) { off = null; words = ''; } else await say("MCSA didn't answer, so we can't say if your answer went. Nothing is shared. Try again when you have signal."); }
    finally { busy = false; }
  }
  async function stop(c: Copy) {
    if (busy) return;
    busy = true;
    try {
      await waiting?.fresh(`details-stop:${c.id}`);
      const r = await fetch('/api/share-details', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: c.id }), signal: AbortSignal.timeout(12_000) });
      if (r.status === 401) { view = 'signed_out'; return; }
      if ((await r.json()).ok !== true) throw new Error();
      list = list.filter((x) => x.id !== c.id); asking = null;
      await say(`Stopped. Our copy is deleted, and ${c.expertHandle} can't open it any more.`);
      document.getElementById('details-h')?.focus();
    } catch { if (await waiting?.keepCall('that you stop sharing your name and area', `details-stop:${c.id}`, '/api/share-details', { id: c.id }, { via: 'DELETE' })) { asking = null; await say(`Until it gets to MCSA, ${c.expertHandle} may still be able to open it.`); } else await say(`MCSA didn't answer, so ${c.expertHandle} may still be able to open it. Try again when you have signal.`); }
    finally { busy = false; }
  }
</script>

<svelte:head><title>Who can see your details · Privacy</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="ST-18" data-state={view}>
    <h1 id="details-h" tabindex="-1">Who can see your details</h1>
    <p class="lede">Your real name, your area or both, if you shared them with a professional you booked. Nobody else can open them.</p>
    <p role="status" class="said">{said}</p>
    <!-- F500: his no and his stop wait on this phone when nothing answers. They never name the professional there -->
    <Waiting bind:this={waiting} href="/privacy/details" sent={() => void load()} />
    {#if view !== 'ok'}<PageState state={view} what="who can see your details" retry={load} />
    {:else}
    {#each asks as a (a.id)}
      <section class="ask" aria-labelledby="ask-{a.id}" data-ask={a.ranOut ? 'ran_out' : 'open'}>
        <h2 id="ask-{a.id}">{a.by} {a.ranOut ? 'asked' : 'asks'} for your name and area</h2>
        <p>Why: {a.why}</p>
        <p class="lk-meta">Asked <time datetime={a.at}>{FMT_DATE_TIME.format(new Date(a.at))}</time></p>
        {#if a.ranOut}<p>This request ran out. We count it as a no, and nothing was shared.</p>
        {:else if off === a.id}
          <label id="off-q" tabindex="-1" for="off-w"><b>What feels off?</b> You can leave this empty. A moderator reads it.</label>
          <textarea id="off-w" bind:value={words} maxlength={MOST} rows="3" autocomplete="off"></textarea>
          <button class="lk-btn wide" aria-disabled={busy} onclick={() => answer(a, 'off')}>{busy ? 'Sending…' : 'Send it, and share nothing'}</button>
          <button class="lk-btn wide ghost" onclick={() => (off = null)}>Back</button>
        {:else}
          <p>You don't have to. Your booking stays the same either way. If you don't answer, it counts as a no.</p>
          <a class="lk-btn wide ghost" href="/bookings/details?id={encodeURIComponent(a.bookingId)}">Allow</a>
          <a class="lk-btn wide ghost" href="/bookings/details?id={encodeURIComponent(a.bookingId)}&less">Allow less</a>
          <button class="lk-btn wide ghost" aria-disabled={busy} onclick={() => answer(a, 'no')}>Say no</button>
          <button class="lk-btn wide ghost" onclick={() => feels(a.id)}>Something feels off</button>
        {/if}
      </section>
    {/each}
    {#if !list.length}<EmptyState icon="shield" text="You don't share your name or area with anybody." />
    {:else}
      <ul>
        {#each list as c (c.id)}
          <li class="lk-card">
            <h2>{c.expertHandle}</h2>
            <p>{c.canOpen ? 'Can open what you shared now.' : "Can't open it now: the booking is not confirmed."}</p>
            <p class="lk-meta">Shared <time datetime={c.since}>{FMT_DATE_TIME.format(new Date(c.since))}</time></p>
            {#if asking === c.id}
              <p id="stop-q" tabindex="-1"><b>Stop sharing with {c.expertHandle}?</b> We delete our copy. What they have already read can't be undone. Your booking stays.</p>
              <button class="lk-btn wide" aria-disabled={busy} onclick={() => stop(c)}>{busy ? 'Stopping…' : 'Yes, stop sharing'}</button>
              <button class="lk-btn wide ghost" onclick={() => (asking = null)}>Keep sharing</button>
            {:else}<button class="lk-btn wide ghost" aria-label="Stop sharing with {c.expertHandle}" onclick={() => ask(c.id)}>Stop sharing</button>{/if}
          </li>
        {/each}
      </ul>
    {/if}
    {/if}
    <a class="back" href="/privacy/access">See each time it was opened</a>
    <a class="back" href="/?screen=privacy" data-sveltekit-reload>Back to the privacy centre</a>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  p, h2 { margin: 0; overflow-wrap: anywhere; }
  h1:focus, #stop-q:focus { outline: none; }
  h2 { font-size: 1.15rem; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  li { display: flex; flex-direction: column; gap: 10px; padding: 16px; }
  .ask { display: flex; flex-direction: column; gap: 10px; padding-bottom: 16px; border-bottom: 1px solid var(--t-muted); }
  .ask h2 { font: 500 calc(22px * var(--lk-a)) / 1.2 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .ask .lk-btn { margin: 0; }
  textarea { width: 100%; box-sizing: border-box; padding: 10px 12px; font: inherit; color: var(--t-text); background: var(--t-bg); border: 1px solid var(--t-muted); border-radius: var(--lk-radius-btn, 3px); }
  #off-q:focus { outline: none; }
  .said { font-weight: 700; }
  .said:empty { position: absolute; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
</style>
