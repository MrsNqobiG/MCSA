<!-- The numbers a part of the app runs on, by who has decided them (F204, F213). Plain (a staff surface), read only. -->
<script lang="ts">
  import type { Setting } from '$lib/server/grootman-settings';
  let { settings }: { settings: Setting[] } = $props();
  const GROUPS = [
    { state: 'open', title: 'Still open', line: 'Nobody has decided these. The app does not guess.' },
    { state: 'standIn', title: 'For now', line: 'The app needs a number to work, so it uses these until you decide.' },
    { state: 'decided', title: 'Decided', line: '' }
  ];
</script>

{#each GROUPS as g (g.state)}
  <section aria-labelledby="gs-{g.state}" data-state={g.state}>
    <h2 id="gs-{g.state}">{g.title}</h2>
    {#if g.line}<p>{g.line}</p>{/if}
    <ul class="rows">{#each settings.filter((s) => s.state === g.state) as s (s.name)}
      <li><h3>{s.name}</h3><p><b>{s.value ?? 'OPEN'}</b></p>{#if s.what}<p>{s.what}</p>{/if}</li>
    {/each}</ul>
  </section>
{/each}

<style>
  section { display: flex; flex-direction: column; gap: 10px; }
</style>
