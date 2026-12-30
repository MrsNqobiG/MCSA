<!-- N87 Join a crew, and ON-15's "Match me". F7 (22 Dec 2026): real, POST /api/crews/match. Rules only: his four picks.
     G113 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import CrewCard from '$lib/look/CrewCard.svelte';
  import CrewPicks from '$lib/look/CrewPicks.svelte';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import { crewWhyNot, match, type CrewCard as Card, type Picks } from '$lib/crews-client';

  const c = CREWS_COMMUNITY.crews;
  let picks = $state<Picks>({ theme: '', language: '', time: '', province: null });
  let found = $state<Card | null | undefined>(undefined);
  let error = $state(''), busy = $state(false), mounted = $state(false);
  onMount(() => { mounted = true; const t = page.url.searchParams.get('theme'); if (c.themes.some((x) => x.id === t)) picks.theme = t!; }); // F172: from what he is working towards
  async function go() {
    if (busy) return;
    found = undefined;
    error = picks.theme && picks.language && picks.time ? '' : 'Pick a theme, a language and a time first.';
    if (error) return;
    busy = true;
    const r = await match(fetch, { ...picks });
    if (r.ok) found = (r.body.crew as Card | null) ?? null;
    else error = crewWhyNot('We could not look for a crew.', r.reason);
    busy = false;
  }
</script>

<svelte:head><title>Join a crew · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crew-join lk-open" data-screen-code="N87">
    <h1>Join a crew</h1>
    <p class="lede">We match only on what you pick here.</p>
    <section class="panel" aria-label="What you want">
      <CrewPicks bind:picks/>
      <p>{c.notAdviceNote}</p>
      {#if error}<p class="err" role="alert">{error}</p>{/if}
      <button type="button" class="lk-btn wide" data-action="n87.match" disabled={!mounted || busy} onclick={go}>{busy ? 'Looking…' : 'Match me'}</button>
    </section>
    <div aria-live="polite" class="out" data-found={found === undefined ? 'none' : found ? 'crew' : 'waiting'}>
      {#if found}<CrewCard crew={found}><a class="lk-btn wide" href="/crews/charter?crew={found.id}">Read the charter</a></CrewCard>
      {:else if found === null}
        <section class="panel"><h2>No crew fits yet</h2><p>{c.noMatchLine} You are on the wait list, and we'll let you know.</p><a class="lk-btn wide" href="/crews/start">Start one</a></section>
      {/if}
    </div>
    <a class="lk-btn ghost wide" href="/crews/browse">See open crews or use a code</a>
    <p class="small"><a href="/crews">Back to My crew</a></p>
  </main>
</LookPage>

<style>
  .crew-join { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.1 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .small a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
