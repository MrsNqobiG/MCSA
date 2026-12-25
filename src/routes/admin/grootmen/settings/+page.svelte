<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
  const GROUPS = [
    { state: 'open', title: 'Still open', line: 'Nobody has decided these. The app does not guess.' },
    { state: 'standIn', title: 'For now', line: 'The app needs a number to work, so it uses these until you decide.' },
    { state: 'decided', title: 'Decided', line: '' }
  ];
</script>

<!-- GM-46 Grootman settings (F204). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Grootman settings</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="GM-46">
  <h1>Grootman settings</h1>
  <p>These can't be changed here. When you decide one, tell the build team and it is changed for everyone.</p>
  {#each GROUPS as g (g.state)}
    <section aria-labelledby="gs-{g.state}" data-state={g.state}>
      <h2 id="gs-{g.state}">{g.title}</h2>
      {#if g.line}<p>{g.line}</p>{/if}
      <ul class="rows">{#each data.settings.filter((s) => s.state === g.state) as s (s.name)}
        <li><h3>{s.name}</h3><p><b>{s.value ?? 'OPEN'}</b></p>{#if s.what}<p>{s.what}</p>{/if}</li>
      {/each}</ul>
    </section>
  {/each}
  <p><a href="/admin/grootmen">Back to grootmen</a></p>
</main>
