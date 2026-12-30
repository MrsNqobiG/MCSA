<!-- MD-19 "Rules and how we work" (L1152): reading, so it stays open, with a search. Plain copy ⟦COPY-UNREVIEWED⟧. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
</script>

<svelte:head><title>Rules and how we work · Moderation</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="MD-19">
    <h1>Rules and how we work</h1>
    <p>To look up while you decide. A part marked "draft" is not a rule until the operator signs it.</p>
    <form method="GET" role="search">
      <label for="q">Find a word</label>
      <input id="q" name="q" type="search" maxlength="60" defaultValue={data.q} />
      <button class="lk-btn wide">Search</button>
    </form>
    {#if data.q}<p role="status">{data.parts.length ? `Showing what mentions "${data.q}".` : `Nothing here mentions "${data.q}".`} <a class="back" href="/moderate/rules" data-sveltekit-reload>Clear search</a></p>{/if}
    {#each data.parts as p (p.title)}
      <section>
        <h2>{p.title}</h2>
        {#if p.draft}<p class="small">Draft, not signed yet</p>{/if}
        {#each p.lines as l, i (i)}{#if l.bullet}<p class="line">{l.text}</p>{:else}<p>{l.text}</p>{/if}{/each}
      </section>
    {/each}
    {#if !data.q}
      <section>
        <h2>Safe words about suicide</h2>
        <p>Not written yet. A clinician has to write this part.</p>
      </section>
    {/if}
    <p><a class="back" href="/moderate/practice" data-sveltekit-reload>Practice shift</a></p>
    <p><a class="back" href="/settings/contact" data-sveltekit-reload>Write to the operator</a></p>
    <p><a class="back" href="/moderate" data-sveltekit-reload>Reports</a></p>
  </main>
</LookPage>

<style>
  p { margin: 0; }
  form { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; }
  label { font-weight: 700; }
  section { display: flex; flex-direction: column; gap: 10px; margin-top: 18px; }
  section p { overflow-wrap: anywhere; }
  h2 { margin: 0; font: 500 calc(26px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  .line { padding-top: 10px; border-top: 1px solid var(--lk-hair); }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
