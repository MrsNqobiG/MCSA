<!-- N86 Crews home. F7 (22 Dec 2026): real, GET /api/crews. His crews, what he asked for, the wait list; no numbers. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import CrewCard from '$lib/look/CrewCard.svelte';
  import { CREWS_COMMUNITY } from '$lib/crews-community.js';
  import { crewWhyNot, loadMine, stopWaiting } from '$lib/crews-client';

  let got = $state<Awaited<ReturnType<typeof loadMine>> | null>(null);
  let error = $state(''), busy = $state(false);
  async function load() { got = null; got = await loadMine(fetch); }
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

<svelte:head><title>My crew · Men's Conference SA</title><meta name="description" content="A crew is 5 to 8 brothers on one theme, with a huddle every week. Growth and peer support, never therapy." /></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crews-home" data-screen-code="N86" data-state={got?.state ?? 'loading'}>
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
          <button type="button" class="lk-btn ghost wide" disabled={busy} onclick={stop}>Stop waiting</button>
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
        <a class="lk-btn wide" href="/crews/join">Join a crew</a>
        <a class="lk-btn ghost wide" href="/crews/browse">See open crews or use a code</a>
        <a class="lk-btn ghost wide" href="/crews/start">Start a crew</a>
      </nav>{/if}
    {:else}<PageState state={got?.state ?? 'loading'} what="your crews" retry={load}/>{/if}
    <section class="panel" aria-labelledby="n86-c">
      <h2 id="n86-c">How the circles fit together</h2>
      <dl>{#each CREWS_COMMUNITY.crews.circles as c (c.name)}<div><dt>{c.name}</dt><dd>{c.line}</dd></div>{/each}</dl>
    </section>
    <p class="small"><a href="/?screen=home">Back to Majita</a></p>
  </main>
</LookPage>

<style>
  .crews-home { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { margin: 0; padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  dl { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  dt { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  dd { margin: 2px 0 0; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
</style>
