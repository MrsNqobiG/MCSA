<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
  const ROLE: Record<string, string> = { expert: 'Professional', moderator: 'Moderator', admin: 'Admin', grootman: 'Grootman' };
</script>

<!-- F223 Who said yes to being asked about the pilot. ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>Who to ask about the pilot</title></svelte:head>
<HelpLink />
<main class="plain-page">
  <h1>Who to ask about the pilot</h1>
  <p>These people said you may ask them. Anybody else has either said no or not answered. Don't ask them why.</p>
  {#if !data.people}<p class="box" role="alert">The list could not be loaded. Open this page again in a moment.</p>
  {:else if data.people.length}<ul>{#each data.people as p (p.handle)}<li><h2>{p.handle}</h2><p>{ROLE[p.role]}</p></li>{/each}</ul>
  {:else}<p>Nobody has said yes yet.</p>{/if}
  <a class="back" href="/staff/choices">Your own choices</a>
  <a class="back" href="/admin">Admin home</a>
</main>
