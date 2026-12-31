<!-- G119 (docs/design/fire-2026-12-25): each booking keeps its card (operator, 26 Dec); the rest is open. -->
<!-- N29 My bookings (first drafted by Gemini, batch 02; wired 19 Dec 2026; F21 upcoming and past, 22 Dec). GET /api/bookings.
     A failure is never shown as "no bookings". Not here: Join (no call provider). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import copy from '../../../config/my-bookings.v0.json';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { keepList } from '$lib/kept-lists';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { bookingLine, canCancel, canRate, groupBookings, isPast, loadMyBookings, when, type Booking } from '$lib/bookings-flow.js';

  type Loaded = Awaited<ReturnType<typeof loadMyBookings>>;
  let result = $state<Loaded | null>(null);
  let now = $state(0);
  const groups = $derived(result?.state === 'ok' ? groupBookings(result.bookings, now) : null);

  async function load() {
    result = null;
    const r = await loadMyBookings(fetch);
    now = Date.now(); result = r;
    if (r.state === 'ok') void keepList('bookings', groupBookings(r.bookings, now).coming.map((b) => ({ t: b.expertHandle, d: [`${b.mode} · ${when(b)}`, bookingLine(b, now)] }))); // F502: what is still to come, for when there is no signal
  }
  onMount(load);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

{#snippet rows(list: Booking[], label: string)}
  <ul class="list" aria-labelledby={label}>
    {#each list as b (b.id)}
      {@const of = `: ${b.expertHandle}, ${when(b)}`}
      <li class="panel">
        <p class="who">{b.expertHandle}</p>
        <p class="small">{b.mode} · {when(b)}</p>
        <p>{bookingLine(b, now)}</p>
        {#if b.paidBy !== undefined && (b.status === 'requested' || b.status === 'confirmed')}<p class="small" data-paid>Free to you{b.paidBy ? `. Paid by ${b.paidBy}` : ''}.</p>{/if}
        {#if b.suggests}<p data-suggests>They suggest {b.suggests}. You choose. It can be any professional in the list.</p>{/if}
        {#if b.passOn}<a class="ghost" href="/bookings/pass-on/{encodeURIComponent(b.passOn)}">Passing you to a colleague<span class="vh">{of}</span></a>{/if}
        <a class="ghost" href="/bookings/confirmation?id={encodeURIComponent(b.id)}">{b.offered && !isPast(b, now) ? 'Answer' : copy.detailsCta}<span class="vh">{of}</span></a>
        {#if canCancel(b) && !isPast(b, now)}<a class="ghost" href="/bookings/change?id={encodeURIComponent(b.id)}">{copy.changeCta}<span class="vh">{of}</span></a>{/if}
        {#if b.status === 'confirmed' && !isPast(b, now)}<a class="ghost" href="/messages/ask?handle={encodeURIComponent(b.expertHandle)}">Send a message<span class="vh">{of}</span></a>{/if}
        {#if canRate(b, now)}<a class="ghost" href="/bookings/after?id={encodeURIComponent(b.id)}">{b.rating ? 'Change my answer' : 'How was it?'}<span class="vh">{of}</span></a>{/if}
      </li>
    {/each}
  </ul>
{/snippet}

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="N29" data-state={result?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    {#if result?.state === 'ok'}
      <a class="primary" href="/?screen=experts">{copy.bookCta}</a>
      {#if result.bookings.length === 0}<EmptyState icon="calendar" text={copy.empty} />{/if}
      {#if groups?.coming.length}<section><h2 id="coming">Coming up</h2>{@render rows(groups.coming, 'coming')}</section>{/if}
      {#if groups?.past.length}<section><h2 id="past">Past and cancelled</h2>{@render rows(groups.past, 'past')}</section>{/if}
      <a class="ghost" href="/bookings/sessions">Your free sessions</a>
      <a class="ghost" href="/bookings/notes">Notes about my sessions</a>
      <a class="ghost" href="/bookings/handover">Notes to pass on</a>
      {#if result.bookings.length >= 20}<p class="small">Your newest 20 are shown. All of them are in your data copy, in Privacy.</p>{/if}
    {:else}<PageState state={result?.state ?? 'loading'} what="your bookings" retry={load} />{/if}
    <!-- G51 -->
    <nav aria-label="About your sessions" class="about">
      <a href="/bookings/session">Your next session</a>
      <a href="/bookings/sessions">Free sessions and codes</a>
    </nav>
  </main>
</LookPage>

<style>
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .panel p, h2 { margin: 0; }
  .who { font: 500 calc(26px * var(--lk-a)) / 1.12 var(--lk-display); overflow-wrap: anywhere; }
  section { display: flex; flex-direction: column; gap: 10px; }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .about { display: flex; flex-direction: column; margin-top: 12px; }
  .about a { min-height: 48px; display: flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
