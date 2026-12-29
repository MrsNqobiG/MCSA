<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
</script>

<!-- X-41 Flexes (F439). ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Flexes</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="X-41">
  <h1>Flexes: your team's board</h1>
  {#if data.board}
    <p>One Flex is one kind of care, done by somebody in the team, in one week. Doing it more often makes no difference. Never speed, never how much, and nobody is ranked.</p>
    {#if data.board.total}
      <p class="box" role="status">Your team: <b>{data.board.total} {data.board.total === 1 ? 'Flex' : 'Flexes'}</b> in the last {data.board.weeks} full weeks.</p>
      <ul class="plain">{#each data.board.actions as a (a.name)}<li>{a.name}: {a.weeks} of {data.board.weeks} weeks</li>{/each}</ul>
    {:else}<p class="box" role="status">Nothing to show for the last {data.board.weeks} full weeks.</p>{/if}
    <p>No prize is decided. Nobody can see here who did what, or who joined.</p>
    <a class="back" href="/staff/choices">Leave Flexes: your choices</a>
  {:else}<p class="box" role="alert">The board could not be loaded. Open this page again in a moment.</p>{/if}
  <a class="back" href="/staff/record">My record</a>
  <a class="back" href="/moderate">Back to your desk</a>
</main>
