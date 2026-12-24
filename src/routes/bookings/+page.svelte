<!-- N29 My bookings (first drafted by Gemini, batch 02; reviewed and wired 19 Dec 2026). Reads his real bookings from the
     existing GET /api/bookings (12 s timeout). States: loading, signed out, error with retry, empty, list. A failure is
     never shown as "no bookings". Help stays first, outside the shell. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { BOOKINGS_FLOW, loadMyBookings, statusLabel, canCancel } from '$lib/bookings-flow.js';

  type Loaded = Awaited<ReturnType<typeof loadMyBookings>>;
  const copy = BOOKINGS_FLOW.n29;
  let result = $state<Loaded | null>(null);

  async function load() {
    result = null;
    result = await loadMyBookings(fetch);
  }
  onMount(load);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main data-screen-code="N29" data-state={result?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    <a class="primary" href="/?screen=experts">{copy.bookCta}</a>

    <div role="status" aria-live="polite">
      {#if result === null}
        <p>{copy.loading}</p>
      {:else if result.state === 'signed_out'}
        <p class="empty">{copy.signedOut}</p>
      {:else if result.state === 'error'}
        <p class="err">{copy.error}</p>
      {:else if result.bookings.length === 0}
        <EmptyState icon="calendar" text={copy.empty} />
      {/if}
    </div>
    {#if result?.state === 'error'}<button type="button" class="ghost" onclick={load}>{copy.retry}</button>{/if}

    {#if result?.state === 'ok' && result.bookings.length > 0}
      <ul class="list" aria-label="Your bookings">
        {#each result.bookings as b (b.id)}
          <li class="panel">
            <p class="who">{b.expertHandle}</p>
            <p class="small">{b.mode} · {b.day} {b.time}</p>
            <p>{statusLabel(b.status)}</p>
            <a class="ghost" href="/bookings/confirmation?id={encodeURIComponent(b.id)}">{copy.detailsCta}</a>
            {#if canCancel(b)}<a class="ghost" href="/bookings/change?id={encodeURIComponent(b.id)}">{copy.changeCta}</a>{/if}
          </li>
        {/each}
      </ul>
    {/if}
    <!-- G51 -->
    <nav aria-label="About your sessions" class="about">
      <a href="/bookings/session">Your next session</a>
      <a href="/bookings/sessions">Free sessions and codes</a>
      <a href="/bookings/share-details">What a professional sees</a>
      <a href="/bookings/refer">Refer a brother</a>
    </nav>
  </main>
</LookPage>

<style>
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .panel p { margin: 0; }
  .who { font-weight: 700; }
  .about { display: flex; flex-direction: column; margin-top: 12px; }
  .about a { min-height: 48px; display: flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
