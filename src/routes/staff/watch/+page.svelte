<script lang="ts">
  import '$lib/plain-page.css';
  import HelpLink from '$lib/HelpLink.svelte';
  let { data } = $props();
</script>

<!-- MD-21 What the system watches you for (F165). ⟦COPY-UNREVIEWED⟧ The numbers come from the config the checks run on. Plain, server-only. -->
<svelte:head><title>What the system watches</title></svelte:head>
<HelpLink />
<main class="plain-page" data-screen-code="MD-21">
  <h1>What the system watches</h1>
  <p>These checks guard the men who trust us, and you if somebody else uses your account. They count things. They never read what a man wrote. A person looks at every one that goes off, and no computer decides about you.</p>
  <p>The numbers are the ones in use now. They are first settings, tried on made-up data only, and a security reviewer still has to check them.</p>
  {#snippet list(rows: typeof data.you)}
    <ul>{#each rows as r (r.name)}
      <li><h3>{r.name}</h3><p><b>What it reads:</b> {r.reads}</p><p><b>When it goes off:</b> {r.when}</p><p><b>What happens then:</b> {r.then}</p></li>
    {/each}</ul>
  {/snippet}
  <h2>About your work</h2>
  {@render list(data.you)}
  <h2>About the app</h2>
  {@render list(data.app)}
  <a class="back" href="/staff/record">My record</a>
</main>
