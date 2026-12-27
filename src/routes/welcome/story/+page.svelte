<!-- G119 (docs/design/fire-2026-12-25; operator, 26 Dec: "Please use your discernment ... what to keep a card on"): each step is one slide, so it keeps its card -->
<!-- ON-28 Welcome story, skippable (Gemini batch 03, reviewed 19 Dec 2026). Four short panels; Skip is always visible
     and goes to A2, the consent screen (/?screen=popia). Nothing stored. Read-aloud uses the phone's own voice. -->
<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { ONBOARDING_CONFIG } from '$lib/onboarding.js';

  const copy = ONBOARDING_CONFIG.on28;
  const panels = copy.panels;

  let index = $state(0);
  let head = $state<HTMLElement>();
  async function step(by: number) { stopReading(); index += by; await tick(); head?.focus(); }
  let reading = $state(false);
  let voiceNote = $state('');

  const current = $derived(panels[index] ?? panels[0]);
  const isLast = $derived(index >= panels.length - 1);

  function readPanel() {
    voiceNote = '';
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      voiceNote = 'This phone has no voice ready for read-aloud right now.';
      return;
    }
    window.speechSynthesis.cancel();
    reading = true;
    const u = new SpeechSynthesisUtterance(`${current.kicker}. ${current.heading}. ${current.body}`);
    u.onend = () => { reading = false; };
    window.speechSynthesis.speak(u);
  }

  onDestroy(() => stopReading()); // F22: the voice never follows him to the next page
  function stopReading() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    reading = false;
  }
</script>

<svelte:window onpagehide={stopReading} />
<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="story lk-open" data-screen-code="ON-28" data-panel-index={index}>
    <div class="top-bar">
      <p class="lk-label">Step {index + 1} of {panels.length}</p>
      <a class="skip" href="/?screen=popia" data-sveltekit-reload data-action="on28.skip">{copy.skipLabel}</a>
    </div>

    <article class="card">
      <p class="kicker">{current.kicker}</p>
      <h1 bind:this={head} tabindex="-1">{current.heading}</h1>
      <p class="body">{current.body}</p>
    </article>

    <div class="dots" aria-hidden="true">
      {#each panels as p, i (p.kicker)}
        <span class="dot" class:on={i === index}></span>
      {/each}
    </div>

    <div class="acts">
      {#if isLast}
        <a class="lk-btn wide" href="/?screen=popia" data-sveltekit-reload data-action="on28.finish">{copy.finishLabel}</a>
      {:else}
        <button
          type="button"
          class="lk-btn wide"
          data-action="on28.next"
          onclick={() => step(1)}
        >
          {copy.nextLabel}
        </button>
      {/if}

      <div class="row">
        {#if index > 0}
          <button
            type="button"
            class="lk-btn ghost"
            data-action="on28.back"
            onclick={() => step(-1)}
          >
            {copy.backLabel}
          </button>
        {/if}

        {#if reading}
          <button type="button" class="lk-btn ghost" onclick={stopReading}>
            <Icon name="volume-x" size={18}/> <span>Stop</span>
          </button>
        {:else}
          <button type="button" class="lk-btn ghost" data-action="on28.readAloud" onclick={readPanel}>
            <Icon name="volume-2" size={18}/> <span>Read aloud</span>
          </button>
        {/if}
      </div>
      {#if voiceNote}
        <p class="meta" role="status">{voiceNote}</p>
      {/if}
    </div>
  </main>
</LookPage>

<style>
  .story { display: flex; flex-direction: column; gap: var(--rel-md); }
  .top-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .skip { min-height: 48px; padding: 0 8px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; font-size: calc(15px * var(--lk-a)); text-decoration: underline; }
  .card { padding: 20px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .kicker { margin: 0; font: 700 calc(11px * var(--lk-a)) / 1.2 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-accent); }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.55; color: var(--t-text); }
  .dots { display: flex; justify-content: center; gap: 8px; }
  .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--t-wash); box-shadow: inset 0 0 0 1px var(--lk-hair); }
  .dot.on { background: var(--w-ember); box-shadow: none; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .row button { flex: 1 1 120px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  .card h1 { overflow-wrap: anywhere; }
</style>
