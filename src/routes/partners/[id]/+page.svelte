<!-- N122 Partner profile (F268: real ones; first drafted by Gemini, 19 Dec 2026). Always shows "Not a health professional". ⟦COPY-UNREVIEWED⟧
     A concern about a real partner goes to a person through Contact; a made-up one says that nothing is sent. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { WHEN } from '$lib/sa-time';
  import { PARTNERS_CONFIG, categoryLabel } from '$lib/partners.js';

  let { data } = $props();
  const p = $derived(data.partner);
  const copy = PARTNERS_CONFIG.copy;
  let reportNote = $state('');
</script>

<svelte:head><title>{p?.name ?? 'Community partner'} · Community partners</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="lk-open" data-screen-code="N122">
    {#if !p}
      <h1>Community partner</h1>
      {#if data.state === 'gone'}<p class="note" role="status">No longer listed.</p>
      {:else}<p class="note" role="alert">This partner could not be loaded. Check your signal and open this page again.</p>{/if}
    {:else}
    {#if !data.real}<p class="lk-label demo-chip" role="note">Demo data</p>{/if}
    <h1>{p.name}</h1>
    <p class="not-pro">{p.notHealthProfessionalLabel}</p>
    {#if !data.real}<p class="note" role="note">{copy.demoNote}</p>{/if}

    <section class="panel">
      <p>{p.offer}</p>
      <dl class="facts">
        <div><dt>Kind</dt><dd>{categoryLabel(p.category)}</dd></div>
        <div><dt>Province</dt><dd>{p.province}</dd></div>
        <div><dt>Languages</dt><dd>{p.languages.join(', ')}</dd></div>
        <div><dt>Cost</dt><dd>{p.cost}</dd></div>
      </dl>
    </section>

    {#if data.talks.length}<section aria-labelledby="talk-h"><h2 id="talk-h">Coming up with them</h2>{#each data.talks as t (t.id)}<p class="help-out"><a href="/events/on/{t.id}">{t.title}</a><br />{WHEN.format(new Date(t.from))} · {t.where ?? 'Online'}</p>{/each}</section>{/if}
    {#if data.lessons.length}<section aria-labelledby="less-h"><h2 id="less-h">Their lessons</h2>{#each data.lessons as l (l.id)}<p class="help-out" id="l-{l.id}"><a href="/better-man/lessons/{l.id}">{l.title}</a></p>{/each}{#if data.next}<p class="help-out"><a href="?pages={data.next}#l-{data.lessons.at(-1)?.id}">Show older lessons</a></p>{/if}</section>{/if}
    <section class="panel" aria-labelledby="pro-h">
      <h2 id="pro-h">{copy.needProHeading}</h2>
      <p class="small">{copy.needProLead}</p>
      <a class="ghost" href="/?screen=experts">{copy.findProLabel}</a>
    </section>

    {#if data.real}<a class="ghost" href="/settings/contact?partner={encodeURIComponent(p.name)}">{copy.reportLabel}</a>
    {:else}<button type="button" class="ghost" onclick={() => (reportNote = copy.reportNotConnected)}>{copy.reportLabel}</button>
    <p class="small" role="status" aria-live="polite">{reportNote}</p>
    {#if reportNote}<p class="help-out"><a href="/help" data-sveltekit-reload>Open the help numbers</a></p>{/if}
    {/if}
    {/if}

    <p class="small"><a href="/partners">Back to community partners</a></p>
  </main>
</LookPage>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .not-pro { align-self: flex-start; margin: 0; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-weight: 700; }
  .note { margin: 0; padding: 10px 12px; border-radius: var(--lk-radius-card); box-shadow: inset 0 0 0 1px var(--lk-hair); color: var(--t-muted); }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .panel p, .panel h2 { margin: 0; }
  .facts { margin: 0; display: grid; gap: 8px; }
  dt { font-weight: 700; font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  dd { margin: 0; }
  .help-out a { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
  .small a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; font-weight: 700; text-decoration: underline; }
</style>
