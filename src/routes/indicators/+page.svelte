<!-- N74 Open indicators, Tier 0 (F374). Anyone, signed in or not. ⟦COPY-UNREVIEWED⟧ ⟦LAWYER-UNSIGNED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { quarterName } from '$lib/quarter';
  import { FMT_DAY } from '$lib/sa-time';
  let { data } = $props();
</script>

<svelte:head><title>What men did · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="nums" data-screen-code="N74">
  <h1>What men did</h1>
  <p>We don't measure how long men stay in the app. We look at what they do with other people. These are totals, for three months at a time. Never a name.</p>
  {#if data.down}
    <p role="alert">The numbers didn't load. That doesn't mean there are none. Open this page again in a moment.</p>
  {:else}
    {#each data.all as r (r.quarter)}
      <section aria-labelledby="q-{r.quarter}" data-quarter={r.quarter}>
        <h2 id="q-{r.quarter}">{quarterName(r.quarter)}</h2>
        {#if Object.values(r.figures).every((n) => n === null)}<p>Too few men to show any number.</p>
        {:else}<dl>{#each data.items as [k, label] (k)}<div data-figure={k}><dt>{label}</dt><dd>{r.figures[k] === null ? 'Not shown' : `About ${r.figures[k]}`}</dd></div>{/each}</dl>{/if}
        <p class="small">Made public on {FMT_DAY.format(new Date(r.at))}.</p>
      </section>
    {:else}<p role="status" data-empty>No numbers yet. They come here once three months are over and two admins agree on them.</p>{/each}
    <p>Only men who switched on "Research" in Privacy are counted, each man once. We round down to the ten below. "Not shown" means fewer than {data.least}, which can be none.</p>
    <p>A number here doesn't prove that the app caused it. We set no targets yet: first we need to know what is normal.</p>
  {/if}
  <p class="links"><a href="/numbers">How our numbers are made</a> <a href="/transparency">What we made public</a> <a href="/settings/contact">Ask us about it</a></p>
</main>
</LookPage>

<style>
  .nums { display: flex; flex-direction: column; gap: 14px; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  h2 { margin: 12px 0 0; overflow-wrap: anywhere; }
  section { padding: 0 0 14px; margin: 0; border-bottom: 1px solid var(--t-line); display: flex; flex-direction: column; gap: 6px; }
  .small { color: var(--t-muted); }
  dl { margin: 0; }
  dl div { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--t-line); font-size: calc(16px * var(--lk-a)); }
  dt { min-width: 0; overflow-wrap: anywhere; }
  dd { margin: 0; font-weight: 700; text-align: right; flex: none; max-width: 45%; }
  .links { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
  .links a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; text-decoration: underline; }
</style>
