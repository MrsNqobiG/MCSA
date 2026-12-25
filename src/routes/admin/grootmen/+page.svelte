<!-- GM-45 Breaks, the first part (F148). Handles and days only: never a goal, a message or a reason. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { FMT_DAY, dayOf } from '$lib/sa-time';
  let { data } = $props();
</script>

<svelte:head><title>Grootmen on a break · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="desk" data-screen-code="GM-45">
  <h1>Grootmen on a break</h1>
  <p>The longest first. These men have nobody walking with them for now. The app can't give a man another grootman yet: that is still done outside it.</p>
  {#if data.resting.length}
    <ul>{#each data.resting as g (g.grootman)}
      <li class="lk-card lk-pad">
        <h2>{g.grootman}</h2>
        <p>Since {FMT_DAY.format(new Date(g.since))}. {g.backOn ? `Back on ${dayOf(g.backOn)}.` : 'He has not said when he is back.'}</p>
        <p>Walks with: {g.men.join(', ')}</p>
      </li>
    {/each}</ul>
  {:else}<p role="status">Nobody is on a break.</p>{/if}
  <p><a class="back" href="/admin">Admin home</a></p>
</main>
</LookPage>

<style>
  .desk { display: flex; flex-direction: column; gap: 14px; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  h2 { margin: 0; overflow-wrap: anywhere; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  li { margin: 0; display: flex; flex-direction: column; gap: 8px; }
  .back { display: inline-flex; align-items: center; min-height: 48px; }
</style>
