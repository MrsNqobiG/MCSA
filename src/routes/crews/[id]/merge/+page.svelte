<!-- MJ-20 Crew merge offer. F8 (22 Dec 2026): real, /api/crews/[id]/merge. His yes moves him alone; any size may keep running.
     G113 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { page } from '$app/state';
  import CrewCard from '$lib/look/CrewCard.svelte';
  import { goto } from '$app/navigation';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import { answerOffer, crewWhyNot, loadOffer } from '$lib/crews-client';

  const id = $derived(page.params.id ?? '');
  let got = $state<Awaited<ReturnType<typeof loadOffer>> | null>(null);
  const offer = $derived(got?.state === 'ok' ? got.offer : null);
  let error = $state(''), busy = $state(false), refused: string[] = [], stayed = $state(false);
  async function load() { got = null; got = await loadOffer(fetch, id, refused); }
  onMount(() => { void load(); });
  async function answer(yes: boolean) {
    if (!offer || busy) return;
    busy = true; error = '';
    const to = offer.id;
    const r = await answerOffer(fetch, id, yes ? { to, agreed: true } : { stay: true });
    if (r.ok && yes) { await goto('/crews/' + to); return; }
    if (!r.ok && r.reason === 'not_open') { refused.push(to); await load(); error = 'You are still in your crew. That one has no place for you right now.'; busy = false; return; }
    if (r.ok) stayed = true; else error = crewWhyNot('Nothing changed. You are still in your crew.', r.reason);
    busy = false;
  }
</script>

<svelte:head><title>Join another crew? · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="merge lk-open" data-screen-code="MJ-20" data-state={stayed ? 'stayed' : got?.state ?? 'loading'}>
    <h1>Join another crew?</h1>
    {#if stayed}<section class="panel" role="status"><h2>You stay as you are</h2><p>A crew of any size can carry on.</p><a class="lk-btn wide" href="/crews/{id}">Back to the crew</a></section>
    {:else if offer}
      <p class="lede">Your crew is small right now. This one is like it and has a place open.</p>
      <CrewCard crew={offer}/>
      <section class="panel" aria-labelledby="mj20-c">
        <h2 id="mj20-c">Their charter</h2>
        <ul class="rules">{#each CREWS_COMMUNITY.crews.charterRules as r (r)}<li class:plain={/crisis/i.test(r)}>{r}</li>{/each}{#if offer.extraLine}<li>{offer.extraLine}</li>{/if}</ul>
        <p>If you say yes, you leave your crew and join this one. The other men decide for themselves, and nobody is told what you chose.</p>
        <p>Your awards, goal ticks and huddle days in your old crew are deleted. What you wrote stays in its chat, which you can no longer open: delete those messages first if you don't want that.</p>
      </section>
      {#if error}<p class="err" role="alert">{error}</p>{/if}
      <button type="button" class="lk-btn wide" data-action="mj20.join" disabled={busy} onclick={() => answer(true)}>I agree, join them</button>
      <button type="button" class="lk-btn ghost wide" data-action="mj20.stay" disabled={busy} onclick={() => answer(false)}>Stay as we are</button>
    {:else if got?.state === 'ok'}<p class="panel" role="status">{#if error}{error}{' '}{/if}There is no crew to offer you right now. Yours can carry on at any size.</p>
    {:else}<PageState state={got?.state ?? 'loading'} what="the offer" retry={load}/>{/if}
    <p class="small"><a href="/crews/{id}">Back to the crew</a></p>
  </main>
</LookPage>

<style>
  .merge { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  /* what he says yes to is the strong thing on the page: large lines with a thin line between them */
  .rules { margin: 0; padding: 0; list-style: none; }
  .rules li { padding: 12px 0; font: 500 min(calc(23px * var(--lk-a)), 11.5vw) / 1.2 var(--lk-display); font-synthesis: none; overflow-wrap: anywhere; }
  /* L1540: this rule says where help is, so it keeps the plain font and size (supervisor, 30 Dec) */
  .rules li.plain { font: 400 calc(15px * var(--lk-a)) / 1.5 var(--lk-body); }
  .rules li + li { border-top: 1px solid var(--lk-hair); }
  .small a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
