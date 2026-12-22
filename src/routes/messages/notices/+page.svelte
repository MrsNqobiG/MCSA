<!-- MS-18 Staff notices. F5 (22 Dec 2026): real, GET /api/notices. Read-only: what was decided about him, newest first. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { MESSAGES_NOTICES } from '$lib/messages-notices.js';
  import { decided, headline, loadNotices, whenSA } from '$lib/notices-client';

  const copy = MESSAGES_NOTICES.ms18;
  let got = $state<Awaited<ReturnType<typeof loadNotices>> | null>(null);
  async function load() { got = null; got = await loadNotices(fetch); }
  onMount(() => { void load(); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="staff-notices" data-screen-code="MS-18" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    {#if got?.state === 'ok'}
      {#if got.notices.length}
        <ul aria-label={copy.title}>
          {#each got.notices as n (n.id)}
            <li class="panel" data-notice={n.kind} data-unread={n.unread}>
              <h2>{headline(n)}{#if n.unread}<span class="new">New</span>{/if}</h2>
              <p class="meta">{whenSA(n.at)}</p>
              <p class="body">{decided(n)}</p>
              {#if n.secondLook}<p class="body">{n.secondLook.state === 'waiting' ? 'Your second look is waiting for another moderator.' : n.secondLook.state === 'changed' ? 'A second moderator changed this.' : 'A second moderator kept this.'}</p>{/if}
              <a class="row-link" href="/messages/notices/decision?id={n.id}">Read why: {headline(n)}</a>
            </li>
          {/each}
        </ul>
      {:else}<EmptyState icon="bell" text={copy.emptyText}/>{/if}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="your notices" retry={load}/>
    {/if}
    <a class="row-link" href="/?screen=dms">Back to Inbox</a>
  </main>
</LookPage>

<style>
  .staff-notices { display: flex; flex-direction: column; gap: var(--rel-md); }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .panel[data-unread='true'] { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .staff-notices h2 { letter-spacing: 0; text-transform: none; color: var(--t-text); margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.2 var(--lk-display); }
  .new { margin-left: 10px; padding: 2px 8px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font: 700 calc(13px * var(--lk-a)) / 1.4 var(--lk-body, system-ui, sans-serif); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .meta { margin: 0; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .row-link { align-self: flex-start; min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; font-size: calc(14.5px * var(--lk-a)); text-decoration: underline; }
</style>
