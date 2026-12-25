<!-- MS-19 Decision notice. F5 (22 Dec 2026): real, GET /api/notices/[id]. Every word comes from the server; the address holds
     only the notice's id, so a crafted link can never show words as an official notice. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import NoticeCard from '$lib/look/NoticeCard.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { MESSAGES_NOTICES } from '$lib/messages-notices.js';
  import { headline, loadNotice } from '$lib/notices-client';

  const copy = MESSAGES_NOTICES.ms19;
  let got = $state<Awaited<ReturnType<typeof loadNotice>> | null>(null);
  async function load() { got = null; got = await loadNotice(fetch, page.url.searchParams.get('id')); }
  onMount(() => { void load(); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="dec-notice" data-screen-code="MS-19" data-state={got?.state ?? 'loading'}>
    {#if got?.state === 'ok'}
      <h1>{headline(got.notice)}</h1>
      <NoticeCard notice={got.notice}/>
    {:else}
      <h1>{copy.title}</h1>
      <PageState state={got?.state ?? 'loading'} what="this notice" retry={load}/>
    {/if}
    <a class="lk-btn ghost wide" href="/messages/notices">Back to Staff notices</a>
  </main>
</LookPage>

<style>.dec-notice { display: flex; flex-direction: column; gap: var(--rel-md); }</style>
