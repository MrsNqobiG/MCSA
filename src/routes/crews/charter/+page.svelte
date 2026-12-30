<!-- MJ-19 Crew charter and small-group privacy. F7 (22 Dec 2026): real, POST /api/crews/[id]/member with his yes. G108 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import CrewCard from '$lib/look/CrewCard.svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import { crewWhyNot, join, loadCharter } from '$lib/crews-client';

  const c = CREWS_COMMUNITY.crews;
  const id = $derived(page.url.searchParams.get('crew') ?? '');
  let got = $state<Awaited<ReturnType<typeof loadCharter>> | null>(null);
  let error = $state(''), busy = $state(false);
  async function load() { got = null; got = id ? await loadCharter(fetch, id) : { state: 'not_found' }; }
  onMount(() => { void load(); });
  async function yes() {
    if (busy) return;
    busy = true; error = '';
    const r = await join(fetch, id);
    if (r.ok) { await goto('/crews/' + id); return; }
    error = crewWhyNot('You did not join.', r.reason); busy = false;
  }
</script>

<svelte:head><title>Crew charter · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="charter lk-open" data-screen-code="MJ-19" data-state={got?.state ?? 'loading'}>
    <h1>Crew charter</h1>
    {#if got && got.state !== 'ok'}<PageState state={got.state} what="this crew" retry={load} gone="This crew has no place open now."/>{/if}
    {#if got?.state === 'not_found'}<a class="lk-btn wide" href="/crews/browse">See open crews</a>{/if}
    {#if got?.state === 'ok'}<CrewCard crew={got.crew}/>{/if}
    <section class="panel" aria-labelledby="mj19-r">
      <h2 id="mj19-r">What we agree to</h2>
      <ul>{#each c.charterRules as r (r)}<li class:plain={/crisis/i.test(r)}>{r}</li>{/each}{#if got?.state === 'ok' && got.crew.extraLine}<li>{got.crew.extraLine}</li>{/if}</ul>
    </section>
    <p class="panel">{c.privacyNote}</p>
    {#if got?.state === 'ok'}
      {#if error}<p class="err" role="alert">{error}</p>{/if}
      <button type="button" class="lk-btn wide" data-action="mj19.join" disabled={busy} onclick={yes}>{busy ? 'Joining…' : 'I agree, join'}</button>
      <a class="lk-btn ghost wide" href="/crews">Not now</a>
    {:else}<p class="small"><a href="/crews">Back to My crew</a></p>{/if}
  </main>
</LookPage>

<style>
  .charter { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  /* what he says yes to is the strong thing on the page: large lines with a thin line between them */
  ul { margin: 0; padding: 0; list-style: none; }
  ul li { padding: 12px 0; font: 500 min(calc(23px * var(--lk-a)), 11.5vw) / 1.2 var(--lk-display); font-synthesis: none; overflow-wrap: anywhere; }
  /* L1540: this rule says where help is, so it keeps the plain font and size (supervisor, 30 Dec) */
  ul li.plain { font: 400 calc(15px * var(--lk-a)) / 1.45 var(--lk-body); }
  ul li + li { border-top: 1px solid var(--lk-hair); }
  .small a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; }
</style>
