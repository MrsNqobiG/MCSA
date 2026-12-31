<!-- G115 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- N100 New majita. F11 (22 Dec 2026): real, /api/welcome. Only cards new men chose to share; no counts and no order of merit. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import Waiting from '$lib/look/Waiting.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import CARD from '../../../../config/welcome-card.v0.json';
  import { stockAvatar } from '$lib/avatar-describe.js';
  import { send } from '$lib/recovered-client';
  import { whyNot } from '$lib/post-client';
  import { loadWelcome, type Welcome } from '$lib/welcome-client';

  let got = $state<Welcome | null>(null), busy = $state(''), waiting = $state<Waiting>();
  async function load() { got = null; got = await loadWelcome(fetch); }
  /** a welcome that waited has gone: the cards he has open stay where they are */
  async function gone() { const now = await loadWelcome(fetch); if (now.state !== 'ok') return; const said = new Set(now.strip.filter((m) => m.welcomed).map((m) => m.handle)); got = got?.state === 'ok' ? { ...got, strip: got.strip.map((m) => (said.has(m.handle) ? { ...m, welcomed: true } : m)) } : now; }
  onMount(() => { void load(); });
  async function more() {
    if (busy || got?.state !== 'ok') return;
    busy = 'more';
    const last = got.strip.length, next = await loadWelcome(fetch, `?after=${got.strip[last - 1].handle}`);
    if (next.state === 'ok') {
      const have = new Set(got.strip.map((m) => m.handle));
      got = { ...got, strip: [...got.strip, ...next.strip.filter((m) => !have.has(m.handle))], more: next.more };
      await tick(); document.getElementById(got.strip.length > last ? `man-${got.strip[last].handle}` : 'nb-title')?.focus();
    } else toast('The next cards did not load. Try again in a moment.', { kind: 'error' });
    busy = '';
  }
  async function welcome(handle: string) {
    if (busy || got?.state !== 'ok' || got.strip.find((m) => m.handle === handle)?.welcomed) return;
    busy = handle;
    await waiting?.fresh(`welcome:${handle}`);
    const r = await send(fetch, 'POST', '/api/welcome', { welcome: handle });
    if (r.ok) got = { ...got, strip: got.strip.map((m) => (m.handle === handle ? { ...m, welcomed: true } : m)) };
    else if (r.reason === 'not_found') { got = { ...got, strip: got.strip.filter((m) => m.handle !== handle) }; await tick(); document.getElementById('nb-title')?.focus(); toast('That card is not here any more.', { kind: 'info' }); }
    // F500: no answer: his welcome waits on his phone and is said once
    else if (r.reason === 'offline' && await waiting?.keepCall(`your welcome to ${handle}`, `welcome:${handle}`, '/api/welcome', { welcome: handle })) { /* the page says it waits */ }
    else toast(whyNot('Your welcome was not sent.', r.reason), { kind: 'error' });
    busy = '';
  }
</script>

<svelte:head><title>New majita · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="new-bros lk-open" data-screen-code="N100" data-state={got?.state ?? 'loading'}>
    <h1 id="nb-title" tabindex="-1">New majita</h1>
    <Waiting bind:this={waiting} href="/majita/new-brothers" sent={() => void gone()} />
    {#if got?.state === 'ok'}
      <p class="lede">New men who chose to share their card. No counts, only a welcome.</p>
      {#if got.strip.length}
        <ul class="list" aria-label="New majita">
          {#each got.strip as m (m.handle)}
            <li class="panel">
              <p class="big">{CARD.cardTitle}</p>
              <div class="man"><img src={stockAvatar(m.handle)} alt="" width="56" height="56"/><div><p class="who" id="man-{m.handle}" tabindex="-1">{#if m.mine}You{:else}<a class="open" href="/?screen=member&man={m.handle}" data-sveltekit-reload>{m.handle}</a>{/if}</p>{#if m.rooms.length}<p class="meta">{m.rooms.join(' · ')}</p>{/if}</div></div>
              {#if m.mine}<a class="lk-btn ghost wide" href="/welcome/card">Your card</a>
              {:else}<button type="button" class="lk-btn wide" class:ghost={m.welcomed} data-action="n100.welcome" aria-disabled={m.welcomed || busy === m.handle} aria-label="{m.welcomed ? 'You welcomed him' : 'Aweh, welcome'}, {m.handle}" onclick={() => welcome(m.handle)}>{m.welcomed ? 'You welcomed him' : 'Aweh, welcome'}</button>{/if}
            </li>
          {/each}
        </ul>
        {#if got.more}<button type="button" class="lk-btn ghost wide" data-action="n100.more" aria-disabled={busy === 'more'} onclick={more}>Show more</button>{/if}
      {:else}<p class="panel" role="status">Nobody new has shared a card in the last two weeks.</p>{/if}
      {#if got.card.standing === 'open' && !got.card.shared}<a class="lk-btn ghost wide" href="/welcome/card">See your own card</a>{/if}
    {:else if got?.state === 'members_only'}<p class="panel" role="status">Welcome cards are for members.</p>
    {:else}<PageState state={got?.state ?? 'loading'} what="the new majita" retry={load}/>{/if}
    <p class="meta"><a href="/?screen=home">Back to Majita</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .new-bros { display: flex; flex-direction: column; gap: var(--rel-md); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { margin: 0; padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .big { margin: 0; font: 500 calc(30px * var(--lk-a)) / 1.12 var(--lk-display); }
  .man { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .man img { border-radius: 50%; flex: none; }
  .open { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; color: inherit; }
  .who { margin: 0; font-weight: 700; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  .meta { margin: 0; font-size: calc(14px * var(--lk-a)); color: var(--t-muted); }
  .meta a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
