<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { FMT_DAY } from '$lib/sa-time';
  let { data } = $props();
  const on = (d: string | null) => (d ? FMT_DAY.format(new Date(d)) : '');
</script>

<!-- N71 Clinical rules status (F229). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>What a clinician must sign</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="N71">
  <h1>What a clinician must sign</h1>
  <p class="box"><b>{data.signed} of {data.of} signed.</b> {data.signed < data.of ? 'Real men must not use the app until all of them are.' : 'If one changes, it must be signed again.'}</p>
  <p>Nobody can sign on this page. A clinician signs outside the app, and the build team adds the signature. If the words change after that, the signature stops counting and it shows here.</p>
  {#each data.groups as g (g.id)}
    <h2 id="g-{g.id}">{g.name}</h2>
    <ul class="rows" aria-labelledby="g-{g.id}">{#each g.sets as s (s.file)}<li data-state={s.state}>
      <h3>{s.name}</h3>
      <p>{s.what}</p>
      <p><b>{s.state === 'signed' ? `Signed by ${s.by}, ${on(s.on)}.` : s.state === 'changed' ? `Changed since ${s.by} signed it on ${on(s.on)}. It must be signed again.` : 'Not signed.'}</b></p>
      <p class="ref">File {s.file}, mark {s.mark}</p>
    </li>{/each}</ul>
  {/each}
  <a class="back" href="/admin">Admin home</a>
</main>

<style>
  .plain-page .rows { padding: 0; margin: 0; gap: 0; }
  .plain-page .rows li { border: 0; border-radius: 0; border-bottom: 1px solid var(--line); padding: 14px 0; gap: 4px; overflow-wrap: anywhere; }
  .ref { font-size: 14px; color: var(--muted); }
</style>
