<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
  const ROLES = [['expert', 'Professional'], ['moderator', 'Moderator'], ['admin', 'Admin']] as const;
  const SAY: Record<string, string> = { yes: 'Yes', reason: 'Yes, after writing why', own: 'Only his own', no: 'No' };
</script>

<!-- AD-01 Role permissions matrix (F187). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>What each role can see</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="AD-01">
  <h1>What each role can see</h1>
  <p>Read this before a person gets a role. It shows what the app does now, and it can't be changed here.</p>
  <p>A professional whose papers are not checked yet can open none of these. Everyone below needs a second step to sign in.</p>
  {#each data.kinds as k, i (k.name)}
    <section aria-labelledby="k-{i}">
      <h2 id="k-{i}">{k.name}</h2>
      <dl>{#each ROLES as [r, word] (r)}<div><dt>{word}</dt><dd class:strong={k.cells[r] !== 'no'}>{SAY[k.cells[r]]}</dd></div>{/each}<div><dt>Men</dt><dd>{k.men}</dd></div></dl>
      {#if k.note}<p>{k.note}</p>{/if}
    </section>
  {/each}
  <h2>Roles the app does not have</h2>
  <p>{data.missing.join(', ')}.</p>
  <a class="back" href="/admin/access">Who has access</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>

<style>
  section { display: flex; flex-direction: column; gap: 6px; border-bottom: 1px solid var(--line); padding-bottom: 14px; }
  dl { margin: 0; display: flex; flex-direction: column; gap: 6px; }
  dl div { display: flex; flex-wrap: wrap; gap: 2px 10px; }
  dt { flex: 0 0 7.5em; }
  dd { margin: 0; flex: 1 1 8em; min-width: 0; }
  .strong { font-weight: 700; }
</style>
