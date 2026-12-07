<script lang="ts">
  // Better Man → Tools (Coping Toolkit spec §3), grouped by need in plain words, never by diagnosis. L406.
  import HelpLink from '$lib/HelpLink.svelte';
  import { TOOLS, NOT_HELP } from '$lib/breathing.js';
</script>

<svelte:head><title>Tools · Men's Conference SA</title></svelte:head>

<HelpLink />
<main class="tools">
  <h1>Tools</h1>
  <p class="lede">Short skills to steady yourself, 1 to 5 minutes. {NOT_HELP}</p>
  <ul>
    {#each TOOLS as t (t.id)}
      <li>
        <a href="/tools/{t.id}">
          <span class="need">{t.need}</span>
          <span class="name">{t.name}</span>
          <span class="level">Evidence: {t.evidence.level.toLowerCase()}</span>
        </a>
      </li>
    {/each}
  </ul>
  <p class="small"><a href="/">Back to the app</a></p>
</main>

<style>
  .tools { max-width: 560px; margin: 0 auto; padding: 12px 16px 32px; }
  h1 { font-size: 26px; margin: 8px 0; }
  .lede, .small { color: var(--muted); font-size: 15px; }
  ul { list-style: none; padding: 0; margin: 16px 0; display: flex; flex-direction: column; gap: 10px; }
  li a { display: flex; flex-direction: column; gap: 2px; min-height: 64px; padding: 12px 14px; border: 1.5px solid var(--line); border-radius: 14px; background: var(--white); color: var(--ink); text-decoration: none; }
  .need { font-size: 13px; color: var(--muted); }
  .name { font-size: 17px; font-weight: 700; }
  .level { font-size: 13px; color: var(--muted); }
</style>
