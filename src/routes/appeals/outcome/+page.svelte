<!-- G121 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- MS-21 Second look: the outcome. F5 (22 Dec 2026): real, GET /api/notices/[id]. The answer always comes with its reason. No
     time is promised while it waits (H17). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { Toaster } from '$lib/look/kit/index.js';
  import { headline, loadNotice, decided } from '$lib/notices-client';

  let got = $state<Awaited<ReturnType<typeof loadNotice>> | null>(null);
  async function load() { got = null; got = await loadNotice(fetch, page.url.searchParams.get('notice')); }
  onMount(() => { void load(); });
  const look = $derived(got?.state === 'ok' ? got.notice.secondLook : null);
</script>

<svelte:head><title>Your second look · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="appeal-out lk-open" data-screen-code="MS-21" data-state={got?.state ?? 'loading'} data-outcome={look?.state ?? 'none'}>
    <h1>Your second look</h1>
    {#if got?.state === 'ok'}
      <section class="panel" aria-live="polite">
        <p class="meta">{headline(got.notice)}</p>
        {#if !look}
          <p class="headline">You haven't asked for a second look at this one.</p>
        {:else if look.state === 'waiting'}
          <p class="headline">Waiting for a second moderator</p>
          <p class="body">It goes to a moderator who didn't make the first decision. The answer comes to Staff notices, with the reason.</p>
        {:else}
          <p class="headline">{look.state === 'changed' ? 'The decision was changed' : 'The decision stays'}</p>
          <p class="body">{look.reason}</p>
          <p class="body">{decided(got.notice)}</p>
        {/if}
      </section>
      <a class="lk-btn wide" href="/messages/notices/decision?id={got.notice.id}">See the first decision</a>
    {:else}
      <PageState state={got?.state ?? 'loading'} what="this second look" retry={load}/>
    {/if}
    <a class="lk-btn ghost wide" href="/messages/notices">Back to Staff notices</a>
  </main>
</LookPage>
<Toaster/>

<style>
  .appeal-out { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 8px; }
  .headline { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
</style>
