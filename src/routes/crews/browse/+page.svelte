<!-- MJ-18 Browse open crews or use a code. F7 (22 Dec 2026): real, GET /api/crews/open. A full crew, a wrong code and a crew
     that is not for him all get the same answer; no counts, and never who shared a code. G108 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import CrewCard from '$lib/look/CrewCard.svelte';
  import { goto } from '$app/navigation';
  import { Field } from '$lib/look/kit/index.js';
  import { crewWhyNot, loadOpen, useCode } from '$lib/crews-client';

  let got = $state<Awaited<ReturnType<typeof loadOpen>> | null>(null);
  let pages = 1, getting = $state(false), noMore = $state('');
  let value = $state(''), error = $state(''), busy = $state(false);
  async function load() { got = null; got = await loadOpen(fetch); }
  /** F489: the next crews go under the ones he has. If they don't come, what he has stays. */
  async function showMore() {
    if (getting || got?.state !== 'ok') return;
    getting = true; noMore = ''; const had = got.crews.length, r = await loadOpen(fetch, pages + 1); getting = false;
    if (r.state !== 'ok') { noMore = 'The other crews did not come. Check your signal and try again.'; return; }
    pages++; got = r; await tick(); document.querySelectorAll<HTMLElement>('.crew-browse [data-charter]')[had]?.focus();
  }
  onMount(() => { void load(); });
  async function check(e: SubmitEvent) {
    e.preventDefault();
    if (busy) return;
    if (!value.trim()) { error = 'Type the code first.'; return; }
    busy = true; error = '';
    const r = await useCode(fetch, value.trim());
    if (r.ok) { await goto('/crews/charter?crew=' + r.id); return; }
    error = r.reason === 'not_open' ? 'That code does not open a crew with a place in it. Check it, or pick one below.' : crewWhyNot('We could not check that code.', r.reason);
    busy = false;
  }
</script>

<svelte:head><title>Open crews · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crew-browse lk-open" data-screen-code="MJ-18" data-state={got?.state ?? 'loading'}>
    <h1>Open crews</h1>
    {#if got?.state === 'ok'}
      <form class="lk-form panel" onsubmit={check} novalidate>
        <Field name="crewCode" label="I have a code" hint="8 letters and numbers." maxlength={24} error={error || undefined} bind:value/>
        <button type="submit" class="lk-btn wide" disabled={busy}>{busy ? 'Checking…' : 'Use code'}</button>
      </form>
      {#each got.crews as c (c.id)}<CrewCard crew={c}><a class="lk-btn wide" data-charter href="/crews/charter?crew={c.id}">Read the charter</a></CrewCard>
      {:else}<p class="panel" role="status">No crew has a place open right now. You can start one, or join the wait list.</p>{/each}
      {#if got.more}<button type="button" class="lk-btn ghost wide" aria-disabled={getting} onclick={showMore}>{getting ? 'Getting more…' : 'Show more crews'}</button>{/if}
      {#if noMore}<p class="err" role="alert">{noMore}</p>{/if}
      <a class="lk-btn ghost wide" href="/crews/start">Start one</a>
      <a class="lk-btn ghost wide" href="/crews/join">Match me instead</a>
    {:else}<PageState state={got?.state ?? 'loading'} what="open crews" retry={load}/>{/if}
    <p class="small"><a href="/crews">Back to My crew</a></p>
  </main>
</LookPage>

<style>
  .crew-browse { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .small a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; }
</style>
