<!-- G115 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- MJ-04 Fireside rules and pins. F10 (22 Dec 2026): real, /api/rooms/[id]/about; ?room=<id>, ?first=1 after he joins. The room's own
     rules come first and the house rules always stand under them: a room rule can add, never take away, and never limits help. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { loadAbout, roomHref } from '$lib/rooms-client';

  let id = $state(''), first = $state(false);
  let got = $state<Awaited<ReturnType<typeof loadAbout>> | null>(null);
  const a = $derived(got?.state === 'ok' ? got.about : null);
  async function load() { got = null; got = id ? await loadAbout(fetch, id) : { state: 'not_found' }; }
  onMount(() => { id = page.url.searchParams.get('room') ?? ''; first = page.url.searchParams.get('first') === '1'; void load(); });
</script>

<svelte:head><title>Fireside rules · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="f10 lk-open" data-screen-code="MJ-04" data-state={got?.state ?? 'loading'}>
    <h1>{a?.name ?? 'Fireside rules'}</h1>
    {#if a}
      <p class="lede">{a.heldBy ? `Held by ${a.heldBy}.` : 'No moderator holds this Fireside yet.'}</p>
      {#if a.own}<section class="panel" aria-labelledby="mj4-r"><h2 id="mj4-r">Rules of this Fireside</h2><ol>{#each a.rules as r, i (i)}<li>{r}</li>{/each}</ol></section>{/if}
      <section class="panel" aria-labelledby="mj4-h"><h2 id="mj4-h">House rules</h2>{#if !a.own}<p>This Fireside has no rules of its own yet. These always count.</p>{/if}<ol>{#each a.house as r, i (i)}<li>{r}</li>{/each}</ol></section>
      <section class="panel" aria-labelledby="mj4-p"><h2 id="mj4-p">Pinned</h2>
        {#if a.pins.length}<ul class="plain">{#each a.pins as p (p.id)}<li>
          {#if p.postId}<a href="/posts/{p.postId}">{p.title}</a>{:else if p.url}<a href={p.url} target="_blank" rel="noopener noreferrer">{p.title} (opens outside the app)</a>{:else}{p.title}{/if}
          <br><span class="small">Pinned by {p.byRole === 'expert' ? 'a verified expert' : 'the moderator'}</span></li>{/each}</ul>
        {:else}<p>Nothing is pinned yet. Only a moderator or a verified expert can pin.</p>{/if}
      </section>
      {#if a.weekly}<a class="lk-btn ghost wide" href="/firesides/ritual?room={encodeURIComponent(id)}">The weekly Fireside</a>{/if}
      <a class="lk-btn wide" href={roomHref(id)} data-action="mj04.gotIt">{first ? 'Got it' : 'Back to the Fireside'}</a>
    {:else}
      <PageState state={got?.state ?? 'loading'} what="the rules" retry={load} gone="This Fireside is not here, or it is for its members only."/>
      <p class="small"><a href="/?screen=rooms">All Firesides</a></p>
    {/if}
  </main>
</LookPage>

<style>
  .f10 { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p, .panel li { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  ol, ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
  /* the rules are the strong thing on the page: large lines, his place in them kept by the number */
  .panel ol { gap: 0; padding-left: min(calc(30px * var(--lk-a)), 14vw); }
  .panel ol li { padding: 12px 0; font: 500 min(calc(23px * var(--lk-a)), 11.5vw) / 1.2 var(--lk-display); font-synthesis: none; }
  .panel ol li + li { border-top: 1px solid var(--lk-hair); }
  .panel ol li::marker { color: var(--w-ember-text); }
  .plain { padding: 0; list-style: none; }
  .small { font-size: calc(14px * var(--lk-a)); }
  .small a { display: inline-flex; align-items: center; min-height: 48px; }
  .panel a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 600; color: var(--t-text); }
</style>
