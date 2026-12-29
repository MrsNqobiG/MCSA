<!-- X-41 Flexes for grootmen (F439). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ A team total only: never a name, a man or a number of people. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Flexes · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="flexes" data-screen-code="X-41">
  <h1>Flexes: the grootmen's board</h1>
  {#if data.board}
    <p>One Flex is one kind of care, done by somebody in the team, in one week. Doing it more often makes no difference. Never speed, never how much, and nobody is ranked. Nothing about your men counts here.</p>
    {#if data.board.total}
      <p role="status">Your team: <b>{data.board.total} {data.board.total === 1 ? 'Flex' : 'Flexes'}</b> in the last {data.board.weeks} full weeks.</p>
      <ul>{#each data.board.actions as a (a.name)}<li>{a.name}: {a.weeks} of {data.board.weeks} weeks</li>{/each}</ul>
    {:else}<p role="status">Nothing to show for the last {data.board.weeks} full weeks.</p>{/if}
    <p>No prize is decided. Nobody can see here who did what, or who joined.</p>
    <p><a href="/grootman/choices">Leave Flexes: your choices</a></p>
  {:else}<p role="alert">The board could not be loaded. Open this page again in a moment.</p>{/if}
  <p><a href="/grootman/record">What's recorded about you</a></p>
  <p><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .flexes { display: flex; flex-direction: column; gap: 14px; }
  p, li { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; }
  p a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
