<!-- PF-07 My pros and bookings (layout and wording first drafted by Gemini, batch 09; recovered 21 Dec 2026, G28). Bookings and
     professionals come from his real GET /api/bookings (the newest 20). Ask an expert is real since F95 (its own pages). Refer a
     brother opens their card (N110, F386). His sponsor and what it offers:
     GET /api/sponsor-code (ST-20, F65). ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import Slow from '$lib/look/Slow.svelte';
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { bookingLine, canRate, groupBookings, loadMyBookings, when } from '$lib/bookings-flow.js';
  import { offerFrom, offerLine, type Offer } from '$lib/sponsor-sessions';

  type Loaded = Awaited<ReturnType<typeof loadMyBookings>>;
  type Row = Extract<Loaded, { state: 'ok' }>['bookings'][number];
  let result = $state<Loaded | null>(null);
  let now = $state(0);
  const groups = $derived(result?.state === 'ok' ? groupBookings(result.bookings, now) : null);

  /** his sponsor: not shown / none / his / no answer. Asked only once his bookings say he is signed in. */
  let cover = $state<'idle' | 'none' | 'error' | Offer>('idle'), asking = $state(false), turn = 0;
  async function loadCover(mine = turn) {
    if (asking && mine === turn) return;
    asking = true;
    const r = await fetch('/api/sponsor-code', { signal: AbortSignal.timeout(12_000) }).catch(() => null);
    // 401: his session ended since the bookings came. 403: this account is not a member's (staff have no sponsor). Neither is "try again".
    const next = !r ? 'error' : r.status === 401 || r.status === 403 ? 'idle' : !r.ok ? 'error' : offerFrom(await r.json().catch(() => null));
    if (mine !== turn) return; // a newer load of the page has taken over
    cover = next; asking = false;
  }
  async function load() {
    const mine = ++turn;
    result = null; cover = 'idle'; asking = false;
    const r = await loadMyBookings(fetch);
    if (mine !== turn) return;
    now = Date.now();
    result = r;
    if (r.state === 'ok') void loadCover(mine);
  }
  onMount(load);
</script>

<svelte:head><title>My pros and bookings · Profile</title></svelte:head>

{#snippet rows(list: Row[], label: string)}
  <ul class="list" aria-label={label}>
    {#each list as b (b.id)}
      <li class="item">
        <p class="who">{b.expertHandle}</p>
        <p class="meta">{b.mode} · {when(b)}</p>
        <p>{bookingLine(b, now)}</p>
        <a class="lk-btn ghost" href="/bookings/confirmation?id={encodeURIComponent(b.id)}" aria-label="Details of the booking with {b.expertHandle}, {when(b)}">Details</a>
        {#if canRate(b, now)}<a class="lk-btn ghost" href="/bookings/after?id={encodeURIComponent(b.id)}" aria-label="{b.rating ? 'Change my answer' : 'How was it?'} {b.expertHandle}, {when(b)}">{b.rating ? 'Change my answer' : 'How was it?'}</a>{/if}
      </li>
    {/each}
  </ul>
{/snippet}

<HelpLink />
<LookPage>
  <main class="my-pros lk-open" data-screen-code="PF-07" data-state={result?.state ?? 'loading'}>
    <h1>My pros and bookings</h1>
    <p class="lede">Your sessions and the professionals you booked. Only you see this page.</p>

    <div role="status" aria-live="polite">
      {#if result === null}<p class="lk-wait">Getting your bookings…<Slow /></p>
      {:else if result.state === 'signed_out'}<p>Sign in to see your bookings. Help never needs an account.</p>
      {:else if result.state === 'error'}<p>Couldn't get your bookings just now. Check your signal and try again.</p>
      {:else if result.bookings.length === 0}<EmptyState icon="calendar" text="No sessions yet. Help and booking live in Help." />
      {/if}
    </div>
    {#if result?.state === 'error'}<button type="button" class="lk-btn ghost wide" onclick={load}>Try again</button>{/if}
    {#if result?.state === 'signed_out'}<a class="lk-btn wide" href="/signin">Sign in</a>{/if}

    {#if groups?.coming.length}
      <section class="panel" aria-labelledby="pf07-next"><h2 id="pf07-next">Coming up</h2>{@render rows(groups.coming, 'Coming up')}</section>
    {/if}
    {#if groups?.pros.length}
      <section class="panel" aria-labelledby="pf07-pros">
        <h2 id="pf07-pros">Professionals who confirmed with you</h2>
        <ul class="list">
          {#each groups.pros as h (h)}<li class="item"><p class="who">{h}</p><a class="lk-btn ghost" href="/pros/{encodeURIComponent(h)}" aria-label="Refer a brother to {h}">Refer a brother</a></li>{/each}
        </ul>
        <a class="lk-btn ghost wide" href="/?screen=experts">Book again</a>
      </section>
    {/if}
    {#if groups?.past.length}
      <section class="panel" aria-labelledby="pf07-past"><h2 id="pf07-past">Past and cancelled</h2>{@render rows(groups.past, 'Past and cancelled')}</section>
    {/if}
    {#if result?.state === 'ok' && result.bookings.length > 0}
      <a class="lk-btn wide" href="/bookings">Manage my bookings</a>
    {/if}

    <section class="panel" aria-labelledby="pf07-ask">
      <h2 id="pf07-ask">Ask an expert</h2>
      <p>One question to a professional you pick. Not for right now: for that, use Help.</p>
      <a class="lk-btn ghost wide" href="/ask-expert/mine">My questions</a>
      <a class="lk-btn ghost wide" href="/ask-expert">Ask a new question</a>
    </section>

    {#if cover !== 'idle' || asking}
      <section class="panel" aria-labelledby="pf07-free" data-cover={asking ? 'loading' : typeof cover === 'object' ? 'on' : cover}>
        <h2 id="pf07-free">Your sponsor</h2>
        <div role="status">
          {#if asking}<p>Getting your sponsor…<Slow /></p>
          {:else if cover === 'error'}<p>Couldn't get your sponsor just now. Your bookings above are not affected.</p>
          {:else if cover === 'none'}<p>No sponsor code saved. If your employer or a sponsor gave you one, add it and what they offer shows here.</p>
          {:else if typeof cover === 'object'}<p>{offerLine(cover)}</p><p>When you book, the session comes from your sponsor first. <a href="/bookings/sessions">See your free sessions</a></p>
          {/if}
        </div>
        <!-- it stays while it is asking again, so his place on the page is not lost -->
        {#if cover === 'error'}<button type="button" class="lk-btn ghost wide" aria-disabled={asking} onclick={() => void loadCover()}>Try again</button>
        {:else if cover === 'none'}<a class="lk-btn ghost wide" href="/settings/sponsor-code">Add a sponsor code</a>
        {:else if typeof cover === 'object'}
          <a class="lk-btn ghost wide" href="/directory">See free services near you</a>
          <a class="back" href="/settings/sponsor-code">Your sponsor code</a>
        {/if}
      </section>
    {/if}
    <p><a class="back" href="/?screen=profile">Back to my profile</a></p>
  </main>
</LookPage>

<style>
  .my-pros { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .item { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 6px; }
  .item p { margin: 0; }
  .item .lk-btn { align-self: flex-start; min-height: 48px; }
  .who { font-weight: 700; overflow-wrap: anywhere; }
  .meta { font-size: calc(13.5px * var(--lk-a)); }
  .demo-chip { align-self: flex-start; margin: 0; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
