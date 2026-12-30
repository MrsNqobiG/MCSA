<!-- MJ-21 Leave or move crew. F7 (22 Dec 2026): real, DELETE and PATCH /api/crews/[id]/member. Nobody in the crew is told.
     G113 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { page } from '$app/state';
  import { crewWhyNot, leave, loadCrew, move } from '$lib/crews-client';

  const id = $derived(page.params.id ?? '');
  let got = $state<Awaited<ReturnType<typeof loadCrew>> | null>(null);
  const crew = $derived(got?.state === 'ok' ? got.crew : null);
  let error = $state(''), busy = $state(false), left = $state(false);
  async function load() { got = null; got = await loadCrew(fetch, id); }
  onMount(() => { void load(); });
  async function go() {
    if (busy) return;
    busy = true; error = '';
    const r = await leave(fetch, id);
    if (r.ok || r.reason === 'not_found') left = true; // already out: an earlier tap got through
    else error = crewWhyNot('You are still in the crew.', r.reason);
    busy = false;
  }
  async function ask(on: boolean) {
    if (!crew || busy) return;
    busy = true; error = '';
    const r = await move(fetch, id, on);
    if (r.ok) got = { state: 'ok', crew: { ...crew, me: { ...crew.me, wantsMove: on } } }; else error = crewWhyNot('Not saved.', r.reason);
    busy = false;
  }
</script>

<svelte:head><title>Leave or move · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crew-leave lk-open" data-screen-code="MJ-21" data-state={left ? 'left' : got?.state ?? 'loading'}>
    <h1>Leave or move</h1>
    {#if left}
      <section class="panel" role="status"><h2>You left the crew</h2><p>Nobody was told. You can join another crew any time.</p><a class="lk-btn wide" href="/crews">Back to My crew</a></section>
    {:else if crew}
      <p class="lede">{crew.name}</p>
      <section class="panel" aria-labelledby="mj21-l">
        <h2 id="mj21-l">Leave this crew</h2>
        <p>Nobody is told, and nobody is told why. You won't see the chat any more. What you wrote stays there: delete those messages first if you don't want that.</p>
        <p>Your crew awards, your ticks on the crew goal and your huddle days in this crew are deleted. That can't be undone.</p>
        <button type="button" class="lk-btn wide" data-action="mj21.leave" disabled={busy} onclick={go}>Leave the crew</button>
      </section>
      <section class="panel" aria-labelledby="mj21-m">
        <h2 id="mj21-m">Move to another crew</h2>
        <div aria-live="polite"><p>{crew.me.wantsMove ? 'You asked to be moved. A moderator can offer you another crew, and you decide.' : 'A moderator can offer you another crew. You read its charter first, and you decide.'}</p><p>Moderators see that you asked. The men in the crew don't.</p></div>
        <button type="button" class="lk-btn ghost wide" data-action="mj21.move" disabled={busy} onclick={() => ask(!crew.me.wantsMove)}>{crew.me.wantsMove ? 'Take that back' : 'Ask to be moved'}</button>
      </section>
      <section class="panel" aria-labelledby="mj21-b">
        <h2 id="mj21-b">If it is about one man</h2>
        <p>You can block him from his profile. You stop seeing each other's messages, and the crew carries on.</p>
      </section>
      {#if error}<p class="err" role="alert">{error}</p>{/if}
      <a class="lk-btn ghost wide" href="/crews/{id}">Stay</a>
    {:else}<PageState state={got?.state ?? 'loading'} what="this crew" retry={load} gone="You are not in this crew."/><p class="small"><a href="/crews">Back to My crew</a></p>{/if}
  </main>
</LookPage>

<style>
  .crew-leave { display: flex; flex-direction: column; gap: var(--rel-md); }
  .lede { overflow-wrap: anywhere; } /* L1542: a crew's name can be one long word */
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .panel h2 { margin: 0; font: 500 min(calc(28px * var(--lk-a)), 12vw) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .err { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 600; }
  .small a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
