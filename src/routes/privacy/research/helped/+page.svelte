<!-- ST-14 Your data helped (F272). ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { quarterName } from '$lib/study-says';
  let { data } = $props();
</script>

<svelte:head><title>Your data helped · Privacy</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="res" data-screen-code="ST-14" data-state={!data.signedIn ? 'signed_out' : data.list ? 'ok' : 'down'}>
    <h1>Your data helped</h1>
    <p class="lede">Only you see this page. MCSA collects nothing for any study yet, so no study has used an answer of yours.</p>
    {#if !data.signedIn}<p>Sign in to see the studies you are in. Help never needs an account.</p><a class="lk-btn wide" href="/signin?next=%2Fprivacy%2Fresearch%2Fhelped">Sign in</a>
    {:else if !data.list}<p role="alert">Your studies could not be loaded. Check your signal and open this page again.</p>
    {:else}
      {#each data.list as s (s.id)}<section aria-labelledby="s-{s.id}"><h2 id="s-{s.id}">{s.title}</h2>
        {#if s.findings.length}<ul>{#each s.findings as f (f.quarter)}<li><h3>{quarterName(f.quarter)}</h3><p class="msg"><b>What men told us:</b> {f.found}</p><p class="msg"><b>What changed:</b> {f.did}</p></li>{/each}</ul>
        {:else}<p>Nothing to read yet. What this study finds is written here, at most once every three months.</p>{/if}
        <a href="/privacy/research/{s.id}">Your receipt, or leave this study</a></section>
      {:else}<p>You are not in a study now, so there is nothing here.</p>{/each}
    {/if}
    <a class="back" href="/privacy/research">Back to research</a>
  </main>
</LookPage>

<style>
  .res, section { display: flex; flex-direction: column; gap: var(--rel-md); } section { gap: 8px; }
  h1, h2, p { margin: 0; overflow-wrap: anywhere; } h2 { font: 500 calc(20px * var(--lk-a)) / 1.2 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .msg { white-space: pre-line; }
  ul { list-style: none; margin: 0; padding: 0; } li { display: flex; flex-direction: column; padding: 8px 0; border-top: 1px solid var(--t-line); overflow-wrap: anywhere; } h3 { margin: 0; font-size: 1em; } li { gap: 6px; }
  section a, .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; align-self: flex-start; }
</style>
