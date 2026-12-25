<!-- ST-18 (F155) Who can see my details. Never shows the words themselves: the phone may be in other hands. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { FMT_DATE_TIME } from '$lib/sa-time';

  type Copy = { id: string; expertHandle: string; since: string; canOpen: boolean };
  let state = $state<'loading' | 'ok' | 'signed_out' | 'error'>('loading');
  let list = $state<Copy[]>([]), said = $state(''), asking = $state<string | null>(null), busy = $state(false);

  async function load() {
    if (state !== 'ok') state = 'loading';
    try {
      const r = await fetch('/api/share-details', { signal: AbortSignal.timeout(12_000) });
      if (r.status === 401) { state = 'signed_out'; return; }
      const d = await r.json();
      if (d.ok !== true) throw new Error();
      list = d.shared; state = 'ok';
    } catch { state = 'error'; }
  }
  onMount(load);
  const say = async (words: string) => { said = ''; await tick(); said = words; };
  async function ask(id: string) { asking = id; await tick(); document.getElementById('stop-q')?.focus(); }
  async function stop(c: Copy) {
    if (busy) return;
    busy = true;
    try {
      const r = await fetch('/api/share-details', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: c.id }), signal: AbortSignal.timeout(12_000) });
      if (r.status === 401) { state = 'signed_out'; return; }
      if ((await r.json()).ok !== true) throw new Error();
      list = list.filter((x) => x.id !== c.id); asking = null;
      await say(`Stopped. Our copy is deleted, and ${c.expertHandle} can't open it any more.`);
      document.getElementById('details-h')?.focus();
    } catch { await say(`MCSA didn't answer, so ${c.expertHandle} may still be able to open it. Try again when you have signal.`); }
    finally { busy = false; }
  }
</script>

<svelte:head><title>Who can see your details · Privacy</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="ST-18" data-state={state}>
    <h1 id="details-h" tabindex="-1">Who can see your details</h1>
    <p class="lede">Your real name and area, if you shared them with a professional you booked. Nobody else can open them.</p>
    <p role="status" class="said">{said}</p>
    {#if state !== 'ok'}<PageState {state} what="who can see your details" retry={load} />
    {:else if !list.length}<EmptyState icon="shield" text="You don't share your name or area with anybody." />
    {:else}
      <ul>
        {#each list as c (c.id)}
          <li class="lk-card">
            <h2>{c.expertHandle}</h2>
            <p>{c.canOpen ? 'Can open your name and area now.' : "Can't open it now: the booking is not confirmed."}</p>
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
  .said { font-weight: 700; }
  .said:empty { position: absolute; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
</style>
