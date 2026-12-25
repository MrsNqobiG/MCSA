<!-- BM-37 · Tool evidence and source [D] (Screens List §3; Coping Toolkit spec §2 "info sheet"). Reviewed from Gemini batch 13,
     19 Dec 2026. What it is → how to do it → evidence level with its source → "not a replacement for help". Evidence lines
     and levels are the spec's own (config/better-man-tools.v0.json); the spec says each figure must be checked against its
     source before public use; the wording is CLINICIAN-UNSIGNED. Source links: http/https only, rel="noopener noreferrer". -->
<script lang="ts">
  import { onDestroy } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { load as loadAccess, speakLines, stopSpeaking } from '$lib/access-prefs.js';
  import { BETTER_MAN_TOOLS, toolById, toolHref, isSafeSourceUrl } from '$lib/better-man-tools.js';

  const tool = $derived(toolById(page.params.id));
  const from = $derived(page.url.searchParams.get('from') === 'heavy' ? '?from=heavy' : '');
  function readAloud() {
    if (tool) speakLines([tool.name, tool.how, `Evidence: ${tool.evidenceLevel}. ${tool.evidenceText}`, BETTER_MAN_TOOLS.notHelpLine], loadAccess(), { lang: 'en', userContent: false });
  }
  onDestroy(() => stopSpeaking());
</script>

<svelte:head><title>Evidence and source · Tools</title></svelte:head>

<HelpLink />
<LookPage>
<main class="evidence" data-screen-code="BM-37">
  {#if !tool}
    <h1>Tool not found</h1>
    <p><a href="/better-man/tools">All tools</a></p>
  {:else}
    <h1>{tool.name}</h1>
    <p class="lede">Evidence: <strong>{tool.evidenceLevel}</strong></p>
    <section class="panel">
      <h2>How to do it</h2>
      <p>{tool.how}</p>
      <h2>What the research says</h2>
      <p>{tool.evidenceText}</p>
      {#if tool.sources.length}
        <ul class="srcs">
          {#each tool.sources.filter((s) => isSafeSourceUrl(s.url)) as s (s.url)}
            <li><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>
          {/each}
        </ul>
      {/if}
      <p class="meta">{BETTER_MAN_TOOLS.notHelpLine}</p>
      <p class="meta">No clinician has signed off these steps or this evidence yet.</p>
    </section>
    <button type="button" class="lk-btn ghost wide" onclick={readAloud}>Read aloud</button>
    <a class="lk-btn wide" href={toolHref(tool) + from}>Open the tool</a>
    <p class="links"><a href="/better-man/tools">All tools</a></p>
  {/if}
</main>
</LookPage>

<style>
  .evidence { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1, .lede { margin: 0; }
  h2 { margin: 0; font: 500 calc(18px * var(--lk-a)) / 1.2 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); display: flex; flex-direction: column; gap: 10px; }
  .panel p { margin: 0; line-height: 1.5; }
  .srcs { margin: 0; padding-left: 20px; }
  .srcs a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); font-weight: 700; overflow-wrap: anywhere; }
  .meta { font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .links { margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
</style>
