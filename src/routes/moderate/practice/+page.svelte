<!-- MD-20 "Practice shift" (L1155): made-up posts in the shape of a real report. No score. Plain copy ⟦COPY-UNREVIEWED⟧. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data, form } = $props();
  const told = $derived(form && 'yours' in form ? form : null);
  const or = (a: string[]) => a.map((s, i) => (i ? s[0].toLowerCase() + s.slice(1) : s)).join(', or ');
</script>

<svelte:head><title>Practice shift · Moderation</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="MD-20">
    <p class="mark"><strong>Practice.</strong> Not a real person.</p>
    {#if data.item}
      <h1>Report {data.at} of {data.of}</h1>
      <article class="lk-card post">
        <p class="small">{data.item.handle}, in {data.item.room}</p>
        <p>{data.item.words}</p>
        <p class="small">The man who reported it wrote: {data.item.reported}.</p>
      </article>
      {#if told}
        <section role="status">
          <h2>{told.same ? 'We would do the same' : 'We would do something else'}</h2>
          <p>You chose: <strong>{told.yours}</strong>.</p>
          {#if !told.same}<p>We would choose: <strong>{or(told.ours)}</strong>.</p>{:else if told.ours.length > 1}<p>Both of these are fair: <strong>{or(told.ours)}</strong>.</p>{/if}
          {#if told.rule}<p>The rule: <strong>{told.rule}</strong>.</p>{/if}
          <p>{told.why}</p>
          {#if told.draft}<p class="small">Draft answer. A clinician has not checked it yet.</p>{/if}
        </section>
        <a class="lk-btn wide" href="?n={data.at + 1}" data-sveltekit-reload>{data.at === data.of ? 'Finish' : 'Next report'}</a>
      {:else}
        <form method="POST" action="?n={data.at}">
          {#if form && 'message' in form}<p class="err" role="alert">{form.message}</p>{/if}
          <fieldset><legend>What would you do?</legend>
            {#each data.choices as c (c.id)}<label><input type="radio" name="pick" value={c.id} required /> {c.label}</label>{/each}</fieldset>
          <button class="lk-btn wide">Decide</button>
        </form>
      {/if}
    {:else if data.at}
      <h1>That was the last one</h1>
      <p role="status">Nothing you chose was saved, and nobody sees how it went. Our answers are suggestions: talk to the team about any you see differently.</p>
      <a class="lk-btn wide" href="/moderate/rules" data-sveltekit-reload>Read the guide</a>
      <p><a class="back" href="?n=1" data-sveltekit-reload>Start again</a></p>
    {:else}
      <h1>Practice shift</h1>
      <p>Decide on {data.of} made-up reports, and see what we would do and why. They never mix with real ones, and nothing is saved. Our answers are a draft until the operator confirms them.</p>
      <p>One of them is about a man who is struggling. You can stop at any time.</p>
      <a class="lk-btn wide" href="?n=1" data-sveltekit-reload>Start</a>
    {/if}
    <p><a class="back" href="/moderate" data-sveltekit-reload>Reports</a></p>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: 14px; }
  p, h1 { margin: 0; }
  .mark { color: var(--t-accent); }
  .post { margin: 0; padding: 18px 20px; display: grid; gap: 10px; overflow-wrap: anywhere; }
  section, form { display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; font: 500 calc(26px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-text); }
  fieldset { border: 0; margin: 0; padding: 0; }
  legend { font-weight: 700; padding: 0 0 6px; }
  label { display: flex; align-items: center; gap: 12px; min-height: 52px; border-top: 1px solid var(--lk-hair); }
  input { width: 22px; height: 22px; flex: none; accent-color: var(--t-accent); }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
