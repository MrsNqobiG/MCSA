<!-- ST-20 Sponsor code (F65; operator 19 Oct, Δ186). He types the code from his employer or sponsor; that sponsor's free
     sessions open for him. The sponsor never learns who joined. No code means the general pool. Crisis help is never limited.
     Booking does not draw on a sponsor's pool yet (professionals' stage): the pool here is as the admins last counted it.
     ⟦COPY-UNREVIEWED⟧ ⟦OPEN-OPERATOR: sessions per man per year, per contract⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { read, send } from '$lib/recovered-client';
  import type { Mine } from '$lib/server/sponsor-codes';

  let got = $state<'loading' | 'ok' | 'signed_out' | 'not_found' | 'error'>('loading');
  let mine = $state<Mine | null>(null), code = $state(''), busy = $state(false), said = $state(''), done = $state(''), asking = $state(false);
  const WHY: Record<string, string> = {
    not_valid: 'That code is not one of ours. Check it and type it again. Nothing changed.',
    expired: 'That code has run out. Ask whoever gave it to you for a new one. Nothing changed.',
    rate_limited: 'Too many tries. Wait an hour and try again. Nothing changed.',
    bad_request: 'Type the code you were given. It is 12 letters and numbers.',
    members_only: 'Sponsor codes are for members.'
  };
  const say = async (id: string) => { await tick(); document.getElementById(id)?.focus(); };
  async function load() {
    got = 'loading';
    const r = await read(fetch, '/api/sponsor-code');
    if (r.state === 'ok') mine = (r.body.mine as Mine | null) ?? null;
    got = r.state;
  }
  async function enter(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    if (!code.trim()) { said = WHY.bad_request; done = ''; return say('sc-said'); }
    busy = true; said = ''; done = '';
    const r = await send(fetch, 'POST', '/api/sponsor-code', { code });
    busy = false;
    if (r.ok) { mine = r.body.mine as Mine; code = ''; done = 'Code accepted.'; return say('sc-done'); }
    if (r.reason === 'signed_out') { got = 'signed_out'; return; }
    if (r.reason === 'already') { await load(); done = 'You already have a sponsor code. Remove it first to use another.'; return say('sc-done'); }
    // only what the server named is said as certain; anything else may have been saved
    said = WHY[r.reason] ?? (r.reason === 'offline' ? 'Needs signal. ' : '') + "MCSA didn't answer, so we can't say if your code was saved. It is still typed here: tap Use this code again. It counts once.";
    await say('sc-said');
  }
  async function remove() {
    if (busy) return;
    busy = true; said = '';
    const r = await send(fetch, 'DELETE', '/api/sponsor-code');
    busy = false;
    if (r.ok) { mine = null; asking = false; done = 'Code removed. You are back on the general pool.'; return say('sc-done'); }
    if (r.reason === 'signed_out') { got = 'signed_out'; return; }
    said = r.reason === 'rate_limited' ? 'Too many tries. Wait an hour and try again. Your code is still on.' : (r.reason === 'offline' ? 'Needs signal. ' : '') + "MCSA didn't answer, so we can't say if your code was removed. Open this page again to see.";
    await say('sc-said');
  }
  onMount(() => { void load(); });
</script>

<svelte:head><title>Sponsor code · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main data-screen-code="ST-20" data-state={got} data-sponsor={got === 'ok' ? (mine ? 'on' : 'none') : undefined}>
    <h1>Sponsor code</h1>
    <p id="sc-said" class="said" role="alert" tabindex="-1">{said}</p>
    <p id="sc-done" class="said" role="status" tabindex="-1">{done}</p>
    {#if got !== 'ok'}<PageState state={got} what="your sponsor code" retry={load}/>
    {:else if mine}
      <dl>
        <div><dt>Paid by</dt><dd>{mine.sponsor}</dd></div>
        <div><dt>Sessions this year</dt><dd>{mine.usedThisYear} of {mine.perYear}</dd></div>
      </dl>
      {#if mine.poolEmpty}
        <p>This sponsor's sessions are used up for now. Your code stays saved, so they open for you when the sponsor adds more.</p>
        <a class="quiet" href="/directory">See free services near you</a>
      {/if}
      <p class="small">Your sponsor never learns who joined. They only get group totals.</p>
      {#if asking}
        <p id="sc-ask" tabindex="-1">Remove your sponsor code? You go back to the general pool. You can type the code in again later.</p>
        <button type="button" class="lk-btn wide" aria-disabled={busy} onclick={remove}>{busy ? 'Removing…' : 'Remove code'}</button>
        <button type="button" class="lk-btn ghost wide" onclick={() => { asking = false; said = ''; }}>Keep my code</button>
      {:else}
        <button type="button" class="lk-btn ghost wide" onclick={() => { asking = true; done = ''; void say('sc-ask'); }}>Remove code</button>
      {/if}
    {:else}
      <p class="lede">Got a code from your employer or a sponsor? It opens their free sessions for you.</p>
      <form onsubmit={enter} novalidate>
        <label for="sc-code">Sponsor code</label>
        <input id="sc-code" bind:value={code} autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" aria-describedby="sc-said" />
        <button type="submit" class="lk-btn wide" aria-disabled={busy}>{busy ? 'Checking…' : 'Use this code'}</button>
      </form>
      <p class="small">Your sponsor never learns who joined. They only get group totals.</p>
      <p class="small">No code? You use the general pool. Help in a crisis is never limited.</p>
    {/if}
    <a class="quiet" href="/profile/pros">Back to my pros and bookings</a>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  p, dl, dd { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  dl { display: flex; flex-direction: column; gap: 12px; }
  dt { color: var(--t-muted); }
  dd { font: 500 calc(20px * var(--lk-a)) / 1.3 var(--lk-display); }
  form { display: flex; flex-direction: column; gap: 12px; }
  label { font-weight: 600; }
  input { min-height: 48px; padding: 0 12px; font: inherit; letter-spacing: 0.06em; color: var(--t-text); background: var(--t-surface); border: 1px solid var(--t-line); border-radius: var(--lk-radius-btn); }
  .small { color: var(--t-muted); }
  .said:empty { display: none; }
  .said:focus, #sc-ask:focus { outline: 2px solid var(--t-text); outline-offset: 4px; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
