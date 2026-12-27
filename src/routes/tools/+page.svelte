<script lang="ts">
  import LookPage from '$lib/look/LookPage.svelte';
  // Better Man → Tools (Coping Toolkit spec §3), grouped by need in plain words, never by diagnosis. L406.
  import HelpLink from '$lib/HelpLink.svelte';
  import { TOOLS, NOT_HELP } from '$lib/breathing.js';
</script>

<svelte:head><title>Tools · Men's Conference SA</title><meta name="description" content="Short skills to steady yourself, 1 to 5 minutes each. They do not replace help from a person." /></svelte:head>

<HelpLink />
<LookPage>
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
</LookPage>

<style>
  /* U2b: the look comes from the shared page shell (look.css .lk-page); here only this page's own cards */
  ul { list-style: none; padding: 0; margin: 4px 0 0; display: grid; gap: 12px; }
  li a { display: grid; gap: 3px; min-height: 64px; padding: 16px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); text-decoration: none; }
  li a:active { background: var(--t-wash); }
  .need { font: 700 calc(10.5px * var(--lk-a)) / 1.3 var(--lk-label); letter-spacing: 0.16em; text-transform: uppercase; color: var(--t-accent); }
  .name { font: 500 calc(24px * var(--lk-a)) / 1.1 var(--lk-display); }
  .level { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
</style>
