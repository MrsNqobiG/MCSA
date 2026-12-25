<script lang="ts">
  import type { PageProps } from './$types';
  import HelpLink from '$lib/HelpLink.svelte';
  const when = (d: string | Date) => new Date(d).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Johannesburg' });
  let { data }: Pick<PageProps, 'data'> = $props();
</script>

<!-- PR-19 ⟦COPY-UNREVIEWED⟧ -->
<svelte:head><title>Practice shifts</title></svelte:head>
<HelpLink />
<main class="plain-page">
  <h1>Practice shifts</h1>
  <p>Who practised, when, and how far they got. It is not a score, and it does not show that someone is ready for a real shift.</p>
  {#if data.runs.length}
    <ul>{#each data.runs as r (r.id)}<li><p><b>{r.by}</b>, {when(r.startedAt)}: {r.finishedAt ? 'finished' : `stopped at step ${r.reached} of ${data.of}`}</p></li>{/each}</ul>
  {:else}<p>Nobody has practised yet.</p>{/if}
  <a class="back" href="/admin">Back to admin</a>
</main>
