<!-- N78 Public release register and transparency report (F262). Anyone, signed in or not. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { quarterName } from '$lib/quarter';
  import { FMT_DAY } from '$lib/sa-time';
  let { data } = $props();
</script>

<svelte:head><title>What we made public · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="nums" data-screen-code="N78">
  <h1>What we made public</h1>
  <p>Every set of numbers MCSA gave to anybody outside the team is listed here, with its date and why. Totals only. Never a name, never what a man wrote.</p>
  {#if data.down}
    <p role="alert">The list didn't load. That doesn't mean it is empty. Open this page again in a moment.</p>
  {:else}
    {#each data.all as r, i (r.quarter)}
      <section aria-labelledby="r-{r.quarter}" data-release={r.quarter}>
        <h2 id="r-{r.quarter}">How we stepped in, {quarterName(r.quarter)}</h2>
        <p class="small">Made public on {FMT_DAY.format(new Date(r.at))}. Why: so anybody can see how often staff stepped in, and what men did with their own data.</p>
        <details open={i === 0}><summary>The numbers<span class="sr"> for {quarterName(r.quarter)}</span></summary>
          {#each r.groups as g (g.id)}
            <h3>{g.name}</h3>
            <dl>{#each g.items as [k, label] (k)}<div data-figure={k}><dt>{label}</dt><dd>{r.figures[k] ?? 'Not shown'}</dd></div>{/each}</dl>
          {/each}
        </details>
      </section>
    {:else}<p role="status" data-empty>Nothing has been made public yet. The first report will be here once two admins agree on it.</p>{/each}
    {#if data.all.length}<p>"Not shown" means fewer than {data.least}, which can be none, or that most of them are one person. A total is also not shown when a part of it is not.</p>{/if}
    {#if data.out.length}
      <section aria-labelledby="out"><h2 id="out">What went to somebody else</h2>
        <ul>{#each data.out as o, i (i)}<li data-out={o.kind}>{o.kind === 'sponsor' ? `Totals for a sponsor, ${quarterName(o.quarter!)}: about how many men joined with its code, had a session, or came to a crew huddle.` : 'A table for a researcher, from made-up data only.'} Agreed on {FMT_DAY.format(new Date(o.at))}. {o.kind === 'sponsor' ? 'Why: so a sponsor can see what it pays for.' : 'Why: a study an ethics committee approved.'}</li>{/each}</ul></section>
    {/if}
  {/if}
  <p class="links"><a href="/indicators">What men did with other people</a> <a href="/numbers">How our numbers are made</a> <a href="/settings/contact">Ask us about it</a> <a href="/settings/about">About MCSA</a></p>
</main>
</LookPage>

<style>
  .nums { display: flex; flex-direction: column; gap: 14px; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  h2 { margin: 12px 0 0; overflow-wrap: anywhere; }
  h3 { margin: 18px 0 0; font: 500 calc(20px * var(--lk-a)) / 1.2 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  section { padding: 0 0 14px; margin: 0; border-bottom: 1px solid var(--t-line); display: flex; flex-direction: column; gap: 6px; }
  ul { margin: 0; padding-left: 1.2em; display: flex; flex-direction: column; gap: 10px; font-size: calc(16px * var(--lk-a)); line-height: 1.5; }
  .small { color: var(--t-muted); }
  summary { min-height: 48px; display: flex; align-items: center; font-weight: 700; text-decoration: underline; cursor: pointer; }
  dl { margin: 0; }
  dl div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--t-line); font-size: calc(16px * var(--lk-a)); }
  dt { min-width: 0; overflow-wrap: anywhere; }
  dd { margin: 0; font-weight: 700; text-align: right; flex: none; max-width: 45%; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .links { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
  .links a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
