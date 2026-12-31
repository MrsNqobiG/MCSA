<!-- G119 (docs/design/fire-2026-12-25; operator, 26 Dec: "Please use your discernment ... what to keep a card on"): a welcome card is a card -->
<!-- N100 Welcome card, "New Bruuuuu!!". F11 (22 Dec 2026): real, /api/welcome. He sees it first; "Share it" and "Not now" weigh the same, and
     nothing shows to anyone without his tap. He can take it back. The share outside the app carries no handle and no tracking. -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import Waiting from '$lib/look/Waiting.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Toggle } from '$lib/look/kit/index.js';
  import CARD from '../../../../config/welcome-card.v0.json';
  import { stockAvatar } from '$lib/avatar-describe.js';
  import { send } from '$lib/recovered-client';
  import { whyNot } from '$lib/post-client';
  import { loadWelcome, type Welcome } from '$lib/welcome-client';

  const copy = CARD;
  let got = $state<Welcome | null>(null), rooms = $state(false), busy = $state(false), error = $state(''), outsideStatus = $state('');
  let waiting = $state<Waiting>();
  let unsure = $state(false); // the server never answered and can't be asked: say neither yes nor no
  const card = $derived(got?.state === 'ok' ? got.card : null);
  const changed = $derived(!!card?.shared && rooms !== card.showRooms);
  const ask = () => loadWelcome(fetch, '?only=card');
  async function load() { got = null; got = await ask(); unsure = false; if (got.state === 'ok') rooms = got.card.showRooms; }
  /** what waited has gone: read again how it stands, and leave a switch he has moved meanwhile as he put it */
  async function gone() { const now = await ask(); if (now.state !== 'ok') return; const moved = changed; got = now; unsure = false; if (!moved) rooms = now.card.showRooms; }
  onMount(() => { void load(); });

  async function save(share: boolean) {
    if (busy || !card) return;
    busy = true; error = ''; unsure = false;
    await waiting?.fresh('welcome-card');
    const r = await send(fetch, 'POST', '/api/welcome', { share, rooms });
    // his own state is read back, so what the page says is what the others see, also when the answer was lost
    const now = await ask();
    if (now.state === 'ok') got = now;
    else if (r.ok) got = { ...(got as Extract<Welcome, { state: 'ok' }>), card: { ...card, shared: share, showRooms: share ? rooms : card.showRooms } };
    else if (r.reason === 'offline') unsure = true;
    const done = !unsure && got?.state === 'ok' && got.card.shared === share && (!share || got.card.showRooms === rooms);
    // F500: no answer, and it does not stand: his choice waits on his phone. A later one takes its place
    const kept = !r.ok && r.reason === 'offline' && !done && await waiting?.keepCall(share ? 'that you share your card' : 'that you take your card back', 'welcome-card', '/api/welcome', { share, rooms });
    if (kept) { /* the page says it waits */ }
    else if (done || unsure) { await tick(); document.getElementById('n100-said')?.focus(); }
    else if (r.ok || r.reason !== 'not_new') error = whyNot(share ? 'Your card was not shared.' : 'Your card was not taken back. It still shows.', r.ok || r.reason === 'offline' ? '' : r.reason);
    busy = false;
  }

  async function shareOutside() {
    const text = copy.outsideText;
    try {
      if (navigator.share) { await navigator.share({ title: "Men's Conference SA", text }); outsideStatus = copy.outsideDoneNotice; return; }
      if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); outsideStatus = copy.outsideCopiedNotice; return; }
      outsideStatus = copy.outsideFailedNotice;
    } catch (e) { outsideStatus = (e as Error)?.name === 'AbortError' ? copy.outsideClosedNotice : copy.outsideFailedNotice; }
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="wcard lk-open" data-screen-code="N100" data-state={got?.state ?? 'loading'} data-shared={unsure ? 'unknown' : card?.shared}>
    <h1>{copy.title}</h1>
    {#if card}
      <p class="lede">{copy.lead}</p>
      <article class="welcome-card" aria-label={copy.spokenCardTitle}>
        <p class="card-title">{copy.cardTitle}</p>
        <img src={stockAvatar(card.handle)} alt="" width="72" height="72" />
        <p class="handle">{card.handle}</p>
        <p class="meta">This is the picture other men see for now.</p>
        {#if rooms && card.rooms.length}<p class="meta">{card.rooms.join(' · ')}</p>{/if}
      </article>
      <p id="n100-said" class="note" role="status" tabindex="-1">{unsure ? copy.unsureNote : changed ? copy.notSavedNote : card.shared ? copy.sharedNote : card.standing === 'open' ? copy.notSharedNote : copy.cannotShare[card.standing]}</p>
      {#if card.rooms.length && card.standing === 'open'}<Toggle bind:checked={rooms} label="Show my Firesides on it" detail="Only the ones that show on your profile." disabled={busy} />{/if}
      <Waiting bind:this={waiting} href="/welcome/card" sent={() => void gone()} />
      {#if error}<p class="err" role="alert">{error}</p>{/if}
      <div class="acts">
        {#if unsure}<button type="button" class="lk-btn wide" data-action="n100.check" onclick={load}>Check again</button>
        {:else if card.shared}
          {#if changed}<button type="button" class="lk-btn wide" data-action="n100.save" aria-disabled={busy} onclick={() => save(true)}>Save the change</button>{/if}
          <button type="button" class="lk-btn ghost wide" data-action="n100.takeBack" aria-disabled={busy} onclick={() => save(false)}>Take it back</button>
        {:else if card.standing === 'open'}
          <button type="button" class="lk-btn ghost wide" data-action="n100.share" aria-disabled={busy} onclick={() => save(true)}>{busy ? 'Sharing…' : 'Share it'}</button>
          <a class="lk-btn ghost wide" href="/?screen=home" data-sveltekit-reload data-action="n100.notNow">Not now</a>
        {/if}
        {#if !unsure && (card.shared || card.standing !== 'open')}<a class="lk-btn wide" href="/majita/new-brothers">See the new majita</a>{/if}
      </div>
    {:else if got?.state === 'members_only'}<p class="note" role="status">Welcome cards are for members.</p>
    {:else}<PageState state={got?.state ?? 'loading'} what="your card" retry={load} />{/if}
    <button type="button" class="lk-btn ghost wide" data-action="n100.shareOutside" onclick={shareOutside}><Icon name="share-2" size={16} /> <span>{copy.shareOutsideLabel}</span></button>
    <p class="meta" role="status">{outsideStatus}</p>
    {#if card}<p class="meta"><a href="/welcome/walkout">See your walk-out again</a></p>{/if}
  </main>
</LookPage>

<style>
  .wcard { display: flex; flex-direction: column; gap: var(--rel-md); }
  .welcome-card { padding: 22px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .card-title { margin: 0; font: 500 calc(26px * var(--lk-a)) / 1.15 var(--lk-display); color: var(--t-text); }
  .handle { margin: 0; font-weight: 700; font-size: calc(17px * var(--lk-a)); color: var(--t-accent); overflow-wrap: anywhere; }
  .note { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: 8px; }
  .acts button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .welcome-card img { border-radius: 50%; }
  .err { margin: 0; font-weight: 700; }
  .meta a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; font-weight: 700; text-decoration: underline; }
</style>
