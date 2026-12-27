<!-- MS-24 "Why am I seeing this?". F5 (22 Dec 2026): real. ?n=<notification id>; the reason is stored with the line and always
     starts from something he did or chose, never a guess about him (Δ031). An older line without one says so.
     G110 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { buildWhySeeingExplanation, MESSAGES_NOTICES } from '$lib/messages-notices.js';
  import { loadWhy } from '$lib/notices-client';

  const copy = MESSAGES_NOTICES.ms24;
  let got = $state<Awaited<ReturnType<typeof loadWhy>> | null>(null);
  async function load() { got = null; got = await loadWhy(fetch, page.url.searchParams.get('n')); }
  onMount(() => { void load(); });
  const info = $derived(got?.state === 'ok' ? buildWhySeeingExplanation(got.line.why) : null);
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="why-page lk-open" data-screen-code="MS-24" data-state={got?.state ?? 'loading'} data-source={info?.source}>
    <h1>{copy.title}</h1>
    {#if got?.state === 'ok' && info}
      <section class="panel">
        <p class="line">{got.line.text}</p>
        <p class="explain" data-explanation="true">{info.explanation}</p>
      </section>
      <p class="meta">{copy.lead}</p>
      <a class="lk-btn wide" href="/settings/notifications">{copy.changeLabel}</a>
    {:else}
      <PageState state={got?.state ?? 'loading'} what="this notification" retry={load}/>
    {/if}
    <a class="lk-btn ghost wide" href="/?screen=notifs">Back to Notifications</a>
  </main>
</LookPage>

<style>
  .why-page { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0; border: 1px solid var(--lk-hair); border-width: 1px 0; display: flex; flex-direction: column; gap: 10px; }
  .line { margin: 0; font-size: calc(14.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .explain { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.2 var(--lk-display); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
</style>
