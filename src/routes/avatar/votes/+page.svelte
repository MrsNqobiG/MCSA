<!-- ON-22 Men who ask for a new look. F199 (25 Dec 2026): real, /api/avatar/votes. No "no", no count, nothing earned. Where a card shows on Home is
     open (operator) and Home is the Screens builder's. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { presetSrc, stockAvatar } from '$lib/avatar-describe.js';
  import { whyNot } from '$lib/post-client';
  import { fileReport } from '$lib/report-client';
  import { send } from '$lib/recovered-client';
  import { loadAsks } from '$lib/avatar-vote-client';

  let got = $state<Awaited<ReturnType<typeof loadAsks>> | null>(null), busy = $state(''), line = $state<Record<string, { text: string; bad?: boolean }>>({}), foot = $state('');
  async function load() { got = null; got = await loadAsks(fetch); }
  onMount(() => { void load(); });
  async function more() {
    if (busy || got?.state !== 'ok') return;
    busy = 'more'; foot = '';
    const from = got.asks.length, r = await loadAsks(fetch, got.asks[from - 1].id);
    busy = '';
    if (r.state !== 'ok') { foot = "The next ones didn't load. Try again in a moment."; return; }
    got = { ...got, asks: [...got.asks, ...r.asks], more: r.more };
    await tick(); document.getElementById(`ask-${got.asks[from]?.id}`)?.focus();
  }
  async function yes(id: string) {
    if (busy || got?.state !== 'ok') return;
    busy = id;
    const r = await send(fetch, 'POST', '/api/avatar/votes', { ask: id });
    busy = '';
    if (r.ok) { got = { ...got, asks: got.asks.map((k) => (k.id === id ? { ...k, saidYes: true } : k)) }; line[id] = { text: 'You said yes. He is not told who did.' }; }
    else line[id] = { bad: r.reason !== 'not_found', text: r.reason === 'not_found' ? 'This one has ended.' : r.reason === 'forbidden' ? 'Only members can answer. You are signed in as staff.' : whyNot('Your yes was not counted.', r.reason) };
    await tick(); document.getElementById(`ask-${id}`)?.focus();
  }
  async function report(id: string, handle: string) {
    if (busy) return;
    busy = id;
    line[id] = { text: (await fileReport(fetch, 'member', handle, null, null)).line }; // F30: with no signal it waits on this phone
    busy = '';
  }
</script>

<svelte:head><title>Who wants a new look · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main data-screen-code="ON-22" data-state={got?.state ?? 'loading'}>
    <h1>Who wants a new look</h1>
    <p>Give a brother a yes if you want to. There is no "no", and he never sees who answered.</p>
    {#if got?.state === 'ok'}
      {#if got.asks.length}
        <ul>
          {#each got.asks as k (k.id)}
            <li data-ask={k.handle}>
              <img src={presetSrc(k.avatarRecipe) ?? stockAvatar(k.handle)} alt="" width="72" height="72"/>
              <div>
                <h2 id="ask-{k.id}" tabindex="-1">{k.handle} wants a new look. Give him a do-over?</h2>
                <p role="status">{#if line[k.id] && !line[k.id].bad}<strong>{line[k.id].text}</strong>{:else if k.saidYes}You said yes.{/if}</p>
                {#if line[k.id]?.bad}<p role="alert"><strong>{line[k.id].text}</strong></p>{/if}
                {#if !k.saidYes}<button type="button" class="lk-btn wide" aria-disabled={busy === k.id} aria-label="Yes, do-over for {k.handle}" onclick={() => yes(k.id)}>{busy === k.id ? 'One moment…' : 'Yes, do-over'}</button>{/if}
                <button type="button" class="quiet" aria-label="Report {k.handle}" onclick={() => report(k.id, k.handle)}>Report</button>
              </div>
            </li>
          {/each}
        </ul>
        {#if foot}<p role="alert"><strong>{foot}</strong></p>{/if}
        {#if got.more}<button type="button" class="lk-btn ghost wide" aria-disabled={busy === 'more'} onclick={more}>{busy === 'more' ? 'One moment…' : 'Show more'}</button>{/if}
      {:else}<EmptyState icon="users" text="Nobody is asking right now."/>{/if}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="who is asking" retry={load}/>
    {/if}
    <a class="quiet" href="/avatar/ask">Ask for a new avatar yourself</a>
    <a class="quiet" href="/?screen=home">Back to Majita</a>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; gap: 16px; align-items: flex-start; padding: 18px 0; border-top: 1px solid var(--t-line); }
  li > div { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
  img { border-radius: 50%; flex: none; }
  main h2 { margin: 0; letter-spacing: 0; text-transform: none; color: var(--t-text); font: 500 calc(20px * var(--lk-a)) / 1.25 var(--lk-display); overflow-wrap: anywhere; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; }
  p:empty { display: none; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; align-self: flex-start; padding: 0; border: 0; background: none; color: var(--t-text); font: 700 calc(15px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; cursor: pointer; }
</style>
