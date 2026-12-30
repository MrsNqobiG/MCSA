<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  import { WHEN } from '$lib/sa-time';
  let { data } = $props();
</script>

<!-- PR-52, the list (F364). ⟦CLINICIAN-UNSIGNED⟧ ⟦COPY-UNREVIEWED⟧ Plain (an expert surface). Server-only (csr = false). -->
<svelte:head><title>Tools men used</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="PR-52">
  <h1>Tools men used</h1>
  <p>A man in your care can send you how often he finished each tool. It is his choice, and he can stop it.</p>
  {#if data.down}<p class="box" role="alert">This page could not be loaded. Open it again in a moment.</p>
  {:else if data.sent.length}<ul class="plain">{#each data.sent as s (s.id)}<li><a class="back" href="/expert/tool-use/{s.id}">{s.handle}, sent {WHEN.format(s.at)}</a></li>{/each}</ul>
  {:else}<p>Nobody has sent you one. A man finds this under "My patterns" in his tools.</p>{/if}
  <a class="back" href="/expert/bookings">Your sessions and requests</a>
  <a class="back" href="/expert">Back to your page</a>
</main>
