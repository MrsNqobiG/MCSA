<!-- ST-20 Sponsor code (F65; operator 19 Oct, Δ186). He types the code from his employer or sponsor; it is saved.
     F136: it says only whose code is on and what that sponsor offers. No booking records who paid for it, so nothing here counts or promises one. The sponsor never learns who joined. Crisis help is never limited.
     ⟦COPY-UNREVIEWED⟧ ⟦OPEN-OPERATOR: sessions per man per year, per contract⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { read, send } from '$lib/recovered-client';
  import { dayOf } from '$lib/sa-time';
  import type { Mine } from '$lib/server/sponsor-codes';

  let got = $state<'loading' | 'ok' | 'signed_out' | 'not_found' | 'error'>('loading');
  let mine = $state<Mine | null>(null), code = $state(''), busy = $state(false), said = $state(''), done = $state(''), asking = $state(false);
  const WHY: Record<string, string> = {
    not_valid: 'That code is not one of ours. Check it and type it again. Nothing changed.',
    not_yet: "That code doesn't work yet. Ask whoever gave it to you when it starts. Nothing changed.",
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
    const r = await send(fetch, 'POST', '/api/sponsor-code', { code, told: 2 }); // F399: this page says huddles are counted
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
    if (r.ok) { mine = null; asking = false; done = 'Code removed.'; return say('sc-done'); }
    if (r.reason === 'signed_out') { got = 'signed_out'; return; }
    said = r.reason === 'rate_limited' ? 'Too many tries. Wait an hour and try again. Your code is still on.' : (r.reason === 'offline' ? 'Needs signal. ' : '') + "MCSA didn't answer, so we can't say if your code was removed. Open this page again to see.";
    await say('sc-said');
  }
  onMount(() => { void load(); });
</script>

<svelte:head><title>Sponsor code · Men's Conference SA</title></svelte:head>

<HelpLink/>
{#snippet totals(huddles: boolean)}<p class="small" data-totals>Those are about how many men joined, and about how many of them had a session with a professional{huddles ? ' or came to a crew huddle' : ''}, in three months. A number shows only when 10 or more men are in it and 10 or more are not.</p>{/snippet}
<LookPage>
  <main data-screen-code="ST-20" data-state={got} data-sponsor={got === 'ok' ? (mine ? 'on' : 'none') : undefined}>
    <h1>Sponsor code</h1>
    <p id="sc-said" class="said" role="alert" tabindex="-1">{said}</p>
    <p id="sc-done" class="said" role="status" tabindex="-1">{done}</p>
    {#if got !== 'ok'}<PageState state={got} what="your sponsor code" retry={load}/>
    {:else if mine}
      <dl>
        <div><dt>Your sponsor</dt><dd>{mine.sponsor}</dd></div>
        {#if !mine.over}<div><dt>Sessions they offer</dt><dd>{mine.perYear} a year for each man</dd></div>{/if}
      </dl>
      {#if mine.over}<p data-over>Your sponsor's sessions ended on {dayOf(mine.over)}. You can still book a professional yourself.</p>
      {:else}<p>When you book, the session comes from your sponsor first. <a href="/bookings/sessions">See your free sessions</a></p>{/if}
      <a class="quiet" href="/directory">See free services near you</a>
      <p class="small">Your sponsor never learns who joined. They only get group totals.</p>
      {@render totals(mine.told === 2)}
      {#if asking}
        <p id="sc-ask" tabindex="-1">Remove your sponsor code? You can type it in again later, while the code still works.</p>
        <button type="button" class="lk-btn wide" aria-disabled={busy} onclick={remove}>{busy ? 'Removing…' : 'Remove code'}</button>
        <button type="button" class="lk-btn ghost wide" onclick={() => { asking = false; said = ''; }}>Keep my code</button>
      {:else}
        <button type="button" class="lk-btn ghost wide" onclick={() => { asking = true; done = ''; void say('sc-ask'); }}>Remove code</button>
      {/if}
    {:else}
      <p class="lede">Got a code from your employer or a sponsor? Save it here. Your bookings then use that sponsor's sessions first.</p>
      <form onsubmit={enter} novalidate>
        <label for="sc-code">Sponsor code</label>
        <input id="sc-code" bind:value={code} autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" aria-describedby="sc-said" />
        <button type="submit" class="lk-btn wide" aria-disabled={busy}>{busy ? 'Checking…' : 'Use this code'}</button>
      </form>
      <p class="small">Your sponsor never learns who joined. They only get group totals.</p>
      {@render totals(true)}
      <p class="small">No code? You lose nothing. Help in a crisis is never limited.</p>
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
