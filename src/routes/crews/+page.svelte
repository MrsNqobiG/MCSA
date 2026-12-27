<!-- N86 Crews home. F7 (22 Dec 2026): real, GET /api/crews. His crews, what he asked for, the wait list; no numbers. G108 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import Hearth from '$lib/look/Hearth.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import CrewCard from '$lib/look/CrewCard.svelte';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import { crewWhyNot, loadMine, stopWaiting } from '$lib/crews-client';

  let got = $state<Awaited<ReturnType<typeof loadMine>> | null>(null);
  let error = $state(''), busy = $state(false);
  async function load() { got = null; got = await loadMine(fetch); }
  const RINGS = [22, 16, 10, 4]; // the circles, widest first, in the order the words give them
  onMount(() => { void load(); });
  async function stop() {
    if (got?.state !== 'ok' || busy) return;
    busy = true; error = '';
    const r = await stopWaiting(fetch);
    if (r.ok) got = { ...got, waiting: null };
    else error = crewWhyNot('You are still on the wait list.', r.reason);
    busy = false;
  }
</script>

<svelte:head><title>My crew · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crews-home lk-open" data-screen-code="N86" data-state={got?.state ?? 'loading'}>
    {#if got?.state === 'ok'}<Hearth/>{/if}
    <h1>My crew</h1>
    <p class="lede">5 to 8 brothers on one theme, with a huddle every week. Growth and peer support, never therapy.</p>
    {#if got?.state === 'ok'}
      {#each got.crews as c (c.id)}<CrewCard crew={c}><a class="lk-btn wide" href="/crews/{c.id}">Open crew</a></CrewCard>
      {:else}<p class="panel" role="status">{got.membersOnly ? 'Crews are for members. Staff work with them from the moderators\' page.' : 'You are not in a crew yet.'}{#if !got.membersOnly}{' '}<a href="/crews/first">What a crew is</a>{/if}</p>{/each}
      {#if got.waiting}
        <section class="panel" data-waiting>
          <h2>You are on the wait list</h2>
          <p>{got.waiting.theme} · {got.waiting.language} · {got.waiting.time}</p>
          <p>We'll let you know when a crew like this opens.</p>
          {#if error}<p class="err" role="alert">{error}</p>{/if}
          <button type="button" class="go" disabled={busy} onclick={stop}>Stop waiting</button>
        </section>
      {/if}
      {#each got.requests as q, i (i)}
        <section class="panel" data-request={q.status}>
          <h2>{q.name}</h2>
          <p>{q.status === 'requested' ? 'You asked to start this crew. It is waiting for a moderator.' : 'A moderator did not open this crew.'}</p>
          {#if q.reason}<p>The reason: {q.reason}</p>{/if}
        </section>
      {/each}
      {#if !got.membersOnly}<nav class="acts" aria-label="Crew actions">
        <a class={got.crews.length ? 'go' : 'lk-btn wide'} href="/crews/join">Join a crew</a>
        <a class="go" href="/crews/browse">See open crews or use a code</a>
        <a class="go" href="/crews/start">Start a crew</a>
      </nav>{/if}
    {:else}<PageState state={got?.state ?? 'loading'} what="your crews" retry={load}/>{/if}
    <section class="panel" aria-labelledby="n86-c">
      <h2 id="n86-c">How the circles fit together</h2>
      <dl>{#each CREWS_COMMUNITY.crews.circles as c, i (c.name)}<div>
          <dt><svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">{#each RINGS as r, n (r)}<circle cx="24" cy="24" {r} class:on={n === i}/>{/each}</svg>{c.name}</dt><dd>{c.line}</dd></div>{/each}</dl>
    </section>
    <p class="small"><a href="/?screen=home">Back to Majita</a></p>
  </main>
</LookPage>

<style>
  .crews-home { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .crews-home h1:not(:first-child) { margin-top: 0; }
  .panel h2 { margin: 0; font: 500 min(calc(26px * var(--lk-a)), 12vw) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .acts { display: flex; flex-direction: column; gap: 4px; }
  .go { min-width: 48px; min-height: 48px; padding: 0; border: 0; background: none; display: inline-flex; align-items: center; align-self: flex-start; color: var(--w-ember-text); font: 700 calc(15px * var(--lk-a)) / 1.3 "DM Sans", system-ui, sans-serif; text-align: left; text-decoration: underline; text-underline-offset: 3px; }
  /* L1508: each circle sits inside the one before it, and the drawing shows which one the words are about */
  dl { margin: 0; }
  dl div { display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 2px 16px; padding: 14px 0; }
  dl div + div { border-top: 1px solid var(--lk-hair); }
  dt { display: contents; font: 500 min(calc(22px * var(--lk-a)), 11vw) / 1.15 var(--lk-display); }
  dt svg { grid-row: span 2; fill: none; stroke: color-mix(in srgb, var(--t-text) 34%, transparent); }
  dt .on { stroke: var(--w-ember-text); stroke-width: 3.5; }
  dd { grid-column: 2; margin: 0; font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; }
  .small a, .panel a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; }
</style>
