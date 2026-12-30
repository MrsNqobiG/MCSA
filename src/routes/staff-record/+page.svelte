<!-- MD-22 and PR-42 "My record" (L1143): a staff member's own entries, open on the page, nothing to press. Plain copy ⟦COPY-UNREVIEWED⟧. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>My record · Staff</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="MD-22">
    <h1>My record</h1>
    <p>What the app recorded about your work in the last {data.span} days. This page only ever shows your own.</p>
    {#each data.days as d (d.day)}
      <section>
        <h2>{d.day}</h2>
        <ul>
          {#each d.lines as l, i (i)}
            <li><span class="time">{l.time}</span><span class="what">{l.what}{l.outcome ? `: ${l.outcome}` : ''}{#if l.times > 1}<span class="small">{` · ${l.times} times`}</span>{/if}{#if l.reason}<span class="why">Your reason: {l.reason}</span>{/if}</span></li>
          {/each}
        </ul>
      </section>
    {:else}<p>Nothing yet. Signing in, opening a page of men's details and every decision you make will show here.</p>{/each}
    {#if data.more}<p class="small">These are your latest {data.most} entries. Older ones are still kept.</p>{/if}
    <section>
      <h2>Good to know</h2>
      <p>No man's name is shown here. What you do as a member, like posting, isn't listed.</p>
      <p>Nobody can change or delete an entry, not even an administrator. If one looks wrong, tell an administrator.</p>
    </section>
    <p><a class="back" href="/staff-watch" data-sveltekit-reload>What the system watches</a></p>
    <p><a class="back" href={data.back.href} data-sveltekit-reload>{data.back.words}</a></p>
  </main>
</LookPage>

<style>
  p { margin: 0; }
  section { display: flex; flex-direction: column; gap: 8px; margin-top: 14px; }
  h2 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); font-variant-numeric: lining-nums; letter-spacing: 0; text-transform: none; color: var(--t-text); }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: flex; gap: 16px; padding: 12px 0; border-top: 1px solid var(--lk-hair); }
  .time { flex: none; min-width: calc(44px * var(--lk-a)); color: var(--t-muted); font-variant-numeric: tabular-nums; }
  .what { min-width: 0; overflow-wrap: anywhere; }
  .why { display: block; color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
