<!-- N30 Your session, member side (layout first drafted by Gemini, batch 02; recovered 24 Dec 2026, G51). Shows his next
     confirmed session from GET /api/bookings. Nothing in the app can carry a call (a call provider is a section 12.3
     decision), so there is no Join, caption or interpreter switch, and no text box: Gemini's kept his words on the page and
     said "Sent". -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { BOOKINGS_FLOW, loadMyBookings, nextSession, when } from '$lib/bookings-flow.js';

  const copy = BOOKINGS_FLOW.n29;
  let result = $state<Awaited<ReturnType<typeof loadMyBookings>> | null>(null);
  let now = $state(0);
  const next = $derived(result?.state === 'ok' ? nextSession(result.bookings, now) : null);

  async function load() {
    result = null;
    result = await loadMyBookings(fetch);
    now = Date.now();
  }
  onMount(load);
</script>

<svelte:head><title>Your session · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="stack" data-screen-code="N30" data-state={result?.state ?? 'loading'}>
    <h1>Your session</h1>
    <p class="lede">You can't call or video call inside the app yet. This page says what you can do.</p>
    <section class="panel" aria-labelledby="n30-next">
      <h2 id="n30-next">Your next session</h2>
      <div role="status" aria-live="polite">
        {#if result === null}<p>{copy.loading}</p>
        {:else if result.state === 'signed_out'}<p>{copy.signedOut}</p>
        {:else if result.state === 'error'}<p class="err">{copy.error}</p>
        {:else if next}<p><strong>{next.expertHandle}</strong><br />{next.mode} · {when(next)}</p>
        {:else}<p>You have no confirmed session coming up.</p>{/if}
      </div>
      {#if result?.state === 'error'}<button type="button" class="ghost" onclick={load}>{copy.retry}</button>{/if}
      {#if next}<a class="ghost" href="/bookings/change?id={encodeURIComponent(next.id)}">{copy.changeCta}</a>{/if}
      <a class="back" href="/bookings">My bookings</a>
    </section>
    <section class="panel" aria-labelledby="n30-now">
      <h2 id="n30-now">What you can do now</h2>
      <p>For a call or video session, you and the professional agree how to talk. You can write to them in the app once they confirm your session.</p>
      {#if next}<a class="ghost" href="/messages/ask?handle={encodeURIComponent(next.expertHandle)}">Send a message</a>{:else}<a class="ghost" href="/bookings">My bookings</a>{/if}
      <p>You never have to give a phone number here.</p>
    </section>
    <section class="panel" aria-labelledby="n30-later" data-not-built>
      <h2 id="n30-later">What's planned</h2>
      <p>Voice or video in the app, with captions, and a South African Sign Language interpreter if you ask for one.</p>
    </section>
  </main>
</LookPage>

<style>
  .stack { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2, .panel p { margin: 0; }
  h2 { font-size: calc(18px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
