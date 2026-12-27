<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
</script>

<!-- MD-19 Policy library and runbook (F170). ⟦COPY-UNREVIEWED⟧ DRAFT until the operator signs. Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Rules and guidance</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="MD-19">
  <h1>Rules and guidance</h1>
  <p class="box">This is a draft. Nothing here is policy until the operator signs it.</p>
  <form method="GET" class="fields" role="search"><label>Look for a word<input type="search" name="q" value={data.q} maxlength="60" /></label><button>Search</button></form>
  {#if data.q}<p role="status">{data.parts.length ? `What holds "${data.q}":` : `Nothing here holds "${data.q}". Try another word.`} <a class="back" href="/staff/guide">Show everything</a></p>{/if}
  {#each data.parts as p (p.title)}<h2>{p.title}</h2><ul>{#each p.lines as l (l)}<li>{l}</li>{/each}</ul>{/each}
  <a class="back" href="/staff/training">Your training</a>
  <a class="back" href="/staff/practice">Practise on made-up reports</a>
  <a class="back" href="/staff/watch">What the system watches you for</a>
  <a class="back" href="/staff/shift">Your shift</a>
</main>
