<!-- X-39 Demo tour for somebody whose check is not done (F235). ⟦COPY-UNREVIEWED⟧ Words from config/applicant-tour.v0.json. Server-only (csr = false). -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  let { data } = $props();
  const s = $derived(data.stop);
</script>

<svelte:head><title>{s.title} · Tour</title></svelte:head>
<HelpLink />
<LookPage>
  <main class="x39" data-screen-code="X-39">
    <p class="small">Stop {data.at} of {data.most}</p>
    <h1>{s.title}</h1>
    <p>{s.what}</p>
    {#if s.show.length}
      <section aria-label="An example"><p class="tag" role="note"><b>DEMO DATA</b> Nobody real wrote this.</p>
        <ul>{#each s.show as m (m.by)}<li><b>{m.by}</b><p>{m.said}</p></li>{/each}</ul>
        {#if s.under}<p class="small">{s.under}</p>{/if}
      </section>
    {/if}
    {#if data.at < data.most}<a class="lk-btn wide" href="/expert/tour?stop={data.at + 1}">Next</a>{/if}
    {#if data.at > 1}<a class="lk-btn ghost wide" href="/expert/tour?stop={data.at - 1}">Back one stop</a>{/if}
    <a class="end" href="/expert/check">End tour</a>
  </main>
</LookPage>

<style>
  .x39 { display: flex; flex-direction: column; gap: 16px; }
  .x39 p, .x39 h1 { margin: 0; }
  .x39 p { font-size: calc(16px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .x39 .small { font-size: calc(14px * var(--lk-a)); color: var(--t-text); }
  section { display: flex; flex-direction: column; gap: 10px; }
  .tag { padding: 10px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  ul { margin: 0; padding: 0; list-style: none; }
  li { padding: 14px 0; border-bottom: 1px solid var(--t-line); }
  li b { font-size: calc(14px * var(--lk-a)); }
  .end { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
