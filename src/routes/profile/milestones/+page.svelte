<!-- PF-06 My milestones. F3 (22 Dec 2026): real. Only the ones he reached; nothing for the others, and nothing about Help.
     G114 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import EmptyState from '$lib/look/EmptyState.svelte';
  import { PROFILE_SETTINGS } from '$lib/profile-settings.js';
  import { loadMine, longDay } from '$lib/progress-client';

  const copy = PROFILE_SETTINGS.pf06;
  let got = $state<Awaited<ReturnType<typeof loadMine>> | null>(null);
  async function load() { got = null; got = await loadMine(fetch); }
  onMount(() => { void load(); });
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="lk-open" data-screen-code="PF-06" data-state={got?.state ?? 'loading'}>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>
    {#if got?.state === 'ok'}
      {#if got.milestones.length}
        <ul>
          {#each got.milestones as m (m.id)}
            <li class="panel" data-milestone={m.id}>
              <h2>{m.title}</h2>
              <p class="meta">{longDay(m.on)}</p>
              <a class="quiet" href="/milestones/{m.id}">Open or share</a>
            </li>
          {/each}
        </ul>
      {:else}<EmptyState icon="star" text={copy.emptyText} href="/?screen=home" cta="Go to Majita"/>{/if}
      {#if got.plansUnread}<p class="meta" role="note">Your Plans on this phone couldn't be read, so their steps are not counted here.</p>{/if}
    {:else}
      <PageState state={got?.state ?? 'loading'} what="your milestones" retry={load}/>
    {/if}
    <a class="quiet" href="/profile/man-power/how">How Man Power works</a>
    <a class="quiet" href="/?screen=profile">Back to my profile</a>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; overflow-wrap: anywhere; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; align-self: flex-start; color: var(--t-text); font: 700 calc(14px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); text-decoration: underline; }
  h2 { margin: 0; font: 500 calc(34px * var(--lk-a)) / 1.1 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
</style>
