<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data } = $props();
  const g = $derived(data.got), held = (n: number) => (n === 1 ? '1 session' : `${n} sessions`);
  const month = (m: string) => new Intl.DateTimeFormat('en-ZA', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`));
</script>

<!-- PR-44 Thanks and your own numbers (F247). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Thanks and your numbers</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-44">
  <h1>Thanks and your numbers</h1>
  {#if !g}<p class="box" role="alert">This could not be loaded. Open the page again in a moment.</p>
  {:else}
    <h2>From the team</h2>
    {#if g.thanks.length}<ul class="rows">{#each g.thanks as t (t.id)}<li id="t-{t.id}">{#if t.award}<b>{t.award}</b>{/if}<span class="say">{t.words}</span><span>{t.by ?? 'Somebody who has left'}, {FMT_DAY.format(new Date(t.at))}</span></li>{/each}</ul>
      {#if data.next}<a class="back" href="/expert/thanks?pages={data.next}#t-{g.thanks.at(-1)?.id}">Show older ones</a>{/if}
    {:else}<p>Nothing here yet. When an admin thanks you, you read it here.</p>{/if}
    <h2>Your own numbers</h2>
    {#if g.months.when}<p>This month so far: {held(g.months.now)}. Your fullest month: {held(g.months.most)}, in {month(g.months.when)}.</p><p>More is not better, and nobody compares these. If it is too much, <a href="/expert/pause">take a break</a>.</p>
    {:else}<p>You have not held a session yet.</p>{/if}
  {/if}
  <h2>What men say</h2>
  <p>Men can rate a session. Only MCSA staff see those ratings, in groups of ten, and men never do. If staff think you need support, they ask you how it goes.</p>
  <a class="back" href="/expert/check-in">What the team asked you</a>
  <p>Awards for professionals come from the team, never from men’s votes.</p>
  <a class="back" href="/expert/profile">Your profile</a>
</main>

<style>
  .plain-page .rows { list-style: none; padding: 0; margin: 0; display: block; }
  .plain-page .rows li { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 12px 0; display: flex; flex-direction: column; gap: 4px; overflow-wrap: anywhere; }
  .say { white-space: pre-line; }
</style>
