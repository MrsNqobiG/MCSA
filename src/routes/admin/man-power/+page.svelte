<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
</script>

<!-- AD-13 Man Power earn rules (F213). ⟦COPY-UNREVIEWED⟧ Plain (a staff surface). Server-only (csr = false). -->
<svelte:head><title>How men earn Man Power</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="AD-13">
  <h1>How men earn Man Power</h1>
  <p>These points were decided on 25 October 2026. They are the same for every man and can't be changed here.</p>
  <h2>What earns it</h2>
  <p>Each one counts once a day. A man can earn {data.dayMax} points a day at most.</p>
  <ul class="rows">{#each data.kinds as k (k.how)}<li><p><b>{k.points} points</b></p><p>{k.how}.</p>{#if !k.works}<p>Nobody can earn this yet: the app has no way to confirm it.</p>{/if}</li>{/each}</ul>
  <h2>What never earns it</h2>
  <p>{data.never}</p>
  <h2>What it is for</h2>
  <p>{data.what}</p>
  <p>{data.keeps}</p>
  <h2>Who sees a man's total</h2>
  <p>Only the man himself. No admin page shows it.</p>
  <a class="back" href="/admin/settings">Numbers the app runs on</a>
  <a class="back" href="/admin">Back to the admin page</a>
</main>
