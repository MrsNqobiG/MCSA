<!-- L433 · one of his men: the goals he chose to share, and where each stands. It is answered on the goal's own page (N117). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { page } from '$app/state';
  let { data } = $props();
</script>

<svelte:head><title>{data.handle} · co-sign · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="man">
  <h1>{data.handle}</h1>
  <p>The goals he chose to share with you. You can co-sign one, suggest a line, or step aside. You can't change or stop his goal: it's his.</p>
  {#if data.shares.length === 0}
    <p role="status">Nothing to co-sign. When he shares a goal, it shows here.</p>
  {:else}
    <ul>
      {#each data.shares as s (s.shareId)}
        <li class="lk-card lk-pad">
          <h2><a href="/grootman/{page.params.id}/cosign/{s.shareId}" data-sveltekit-preload-data="off">{s.title}</a></h2>
          <p>{s.step}</p>
          <p class="meta">{s.daysShowedUp === 1 ? '1 day' : `${s.daysShowedUp} days`} he showed up when he shared it</p>
          <p class="stand">{s.signed ? 'You co-signed' : s.suggested ? 'You suggested a tweak' : 'Waiting for you'}</p>
        </li>
      {/each}
    </ul>
  {/if}
  <a class="lk-btn wide ghost" href="/grootman/check-in/{page.params.id}" data-sveltekit-preload-data="off">Plan a time to talk</a>
  <a class="lk-btn wide ghost" href="/grootman/task/{page.params.id}" data-sveltekit-preload-data="off">Set him a task</a>
  <p class="back"><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .man { display: flex; flex-direction: column; gap: 14px; }
  h1, h2, p { overflow-wrap: anywhere; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  li { margin: 0; display: flex; flex-direction: column; gap: 6px; }
  h2 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; }
  h2 a { display: flex; align-items: center; min-height: 48px; color: var(--t-ink); }
  .meta { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .stand { font-weight: 700; }
  .back a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
