<!-- ON-02 Add to home screen on iPhone (Gemini batch 03, reviewed 19 Dec 2026). Three steps; read-aloud uses the
     phone's own voice. Nothing stored. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReadAloud from '$lib/ReadAloud.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { ONBOARDING_CONFIG } from '$lib/onboarding.js';

  const copy = ONBOARDING_CONFIG.on02;
  const alreadyInstalled = $derived(page.url.searchParams.get('state') === 'installed');

  const lines = [...copy.steps.map((s) => `Step ${s.number}: ${s.title}. ${s.detail}`), copy.whyLine];
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="iphone" data-screen-code="ON-02">
    <h1>{copy.title}</h1>

    {#if alreadyInstalled}
      <section class="panel" role="status">
        <p><strong>{copy.installedNotice}</strong></p>
        <a class="lk-btn wide" href="/" data-sveltekit-reload>{copy.gotItLabel}</a>
      </section>
    {:else}
      <ol class="steps">
        {#each copy.steps as s (s.number)}
          <li class="step-card">
            <span class="badge" aria-hidden="true">
              <Icon name={s.number === 1 ? 'share-2' : s.number === 2 ? 'download' : 'circle-check'} size={20}/>
            </span>
            <div class="stxt">
              <span class="lk-label">Step {s.number}</span>
              <h2>{s.title}</h2>
              <p class="meta">{s.detail}</p>
            </div>
          </li>
        {/each}
      </ol>

      <p class="why">{copy.whyLine}</p>

      <div class="acts">
        <ReadAloud {lines} label="Read steps aloud" action="on02.readAloud"/>
        <a class="lk-btn wide" href="/" data-sveltekit-reload>{copy.gotItLabel}</a>
      </div>
    {/if}
  </main>
</LookPage>

<style>
  .iphone { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .step-card { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; gap: 14px; align-items: flex-start; }
  .badge { width: 40px; height: 40px; flex: none; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); display: grid; place-items: center; }
  .stxt { display: flex; flex-direction: column; gap: 4px; }
  .stxt h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .why { margin: 0; padding: 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
