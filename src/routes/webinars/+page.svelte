<!-- G121 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- N5 Free webinars, no account (first drafted by Gemini, batch 03; reviewed 19 Dec 2026). One-tap 18+ confirmation
     before content (AGE_POLICY 18_PLUS; help stays reachable before it). Demo talks only, labelled: no recordings exist
     yet, so there is no player and no "save for offline" (Gemini's button saved nothing). The transcript can be read
     aloud by the phone's own speech engine. Copy and demo talks live in config/onboarding.v0.json (another review group). -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { DEMO_WEBINARS, formatDataMb, ONBOARDING_CONFIG } from '$lib/onboarding.js';

  const copy = ONBOARDING_CONFIG.n5;
  const confirmedInUrl = $derived(page.url.searchParams.get('confirmed18') === '1');

  let confirmedLocal = $state(false);
  const confirmed18 = $derived(confirmedInUrl || confirmedLocal);

  let selectedId = $state(DEMO_WEBINARS[0]?.id ?? '');
  let mediaMode = $state<'audio' | 'video'>('audio');
  let reading = $state(false);

  const visibleWebinars = DEMO_WEBINARS;
  const current = $derived(visibleWebinars.find((w) => w.id === selectedId) ?? visibleWebinars[0] ?? null);

  function readTranscript() {
    if (!current || typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      return;
    }
    window.speechSynthesis.cancel();
    reading = true;
    const utterances = current.transcript.map((line) => new SpeechSynthesisUtterance(line));
    const last = utterances[utterances.length - 1];
    if (last) last.onend = () => { reading = false; };
    for (const u of utterances) window.speechSynthesis.speak(u);
  }

  function stopReading() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    reading = false;
  }
</script>

<svelte:head><title>{copy.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="webinars lk-open" data-screen-code="N5" data-age-confirmed={confirmed18 ? 'true' : 'false'}>
    <p class="lk-label demo-chip" role="note">Demo data · no recordings yet</p>
    <h1>{copy.title}</h1>
    <p class="lede">{copy.lead}</p>

    {#if !confirmed18}
      <section class="panel" aria-labelledby="n5-gate-h" data-age-gate="true">
        <h2 id="n5-gate-h">{copy.gateHeading}</h2>
        <p class="meta">{copy.gateLead}</p>
        <div class="acts">
          <button
            type="button"
            class="lk-btn wide"
            data-action="n5.confirm18"
            onclick={() => (confirmedLocal = true)}
          >
            I'm 18 or older
          </button>
          <p class="meta">Under 18? These talks are for men 18 and older. Help is open to anyone: <a href="/help" data-sveltekit-reload>open the help numbers</a>.</p>
        </div>
      </section>
    {:else}
      <p class="notice" role="note">{copy.audioDefaultNote}</p>

      {#if visibleWebinars.length > 0}
        <ul class="list" aria-label="Free webinars list">
          {#each visibleWebinars as w (w.id)}
            <li>
              <button
                type="button"
                class="w-card"
                aria-pressed={current?.id === w.id}
                onclick={() => {
                  selectedId = w.id;
                  mediaMode = 'audio';
                }}
              >
                <span class="w-title">{w.title}</span>
                <span class="w-meta">{w.speaker} · {w.role} · {w.length}</span>
                <span class="w-meta">
                  Audio {formatDataMb(w.audioMb)} · Video {formatDataMb(w.videoMb)}
                </span>
              </button>
            </li>
          {/each}
        </ul>

        {#if current}
          <section class="panel" aria-labelledby="n5-player-h" data-webinar-player={current.id}>
            <h2 id="n5-player-h">{current.title}</h2>
            <p class="meta">{current.speaker} · {current.role} · {current.length}</p>
            <p class="tx">{current.summary}</p>

            <div class="mode-row" role="group" aria-label="Audio or video">
              <button
                type="button"
                class="chip"
                aria-pressed={mediaMode === 'audio'}
                onclick={() => (mediaMode = 'audio')}
              >
                Audio ({formatDataMb(current.audioMb)})
              </button>
              <button
                type="button"
                class="chip"
                data-action="n5.videoMode"
                aria-pressed={mediaMode === 'video'}
                onclick={() => (mediaMode = 'video')}
              >
                Video ({formatDataMb(current.videoMb)})
              </button>
            </div>

            {#if mediaMode === 'video'}
              <p class="warn" role="note" data-video-warning="true">
                <Icon name="triangle-alert" size={18}/>
                <span>{copy.videoWarning}</span>
              </p>
            {/if}

            <p class="meta">{copy.mediaPendingNote}</p>


            <div class="acts">
              {#if reading}
                <button type="button" class="lk-btn ghost wide" onclick={stopReading}>
                  <Icon name="volume-x" size={16}/> <span>Stop reading</span>
                </button>
              {:else}
                <button type="button" class="lk-btn ghost wide" onclick={readTranscript}>
                  <Icon name="volume-2" size={16}/> <span>Read transcript aloud</span>
                </button>
              {/if}
            </div>

            <details class="tx-box">
              <summary>Transcript</summary>
              {#each current.transcript as para (para)}
                <p class="tx">{para}</p>
              {/each}
            </details>
          </section>
        {/if}
      {/if}

      <aside class="panel" aria-labelledby="n5-end-h">
        <h2 id="n5-end-h">{copy.endCardHeading}</h2>
        <p class="meta">{copy.endCardNote}</p>
        <a class="lk-btn wide" href="/">{copy.endCardCta}</a>
      </aside>
    {/if}

    <p class="small"><a href="/">Back to start</a></p>
  </main>
</LookPage>

<style>
  .webinars { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .notice { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(28px * var(--lk-a)) / 1.12 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0; }
  .w-card { width: 100%; min-height: 64px; padding: 14px 16px; border: 0; border-top: 1px solid var(--lk-hair); background: none; color: var(--t-text); text-align: left; display: flex; flex-direction: column; gap: 4px; cursor: pointer; font: inherit; }
  .w-card[aria-pressed='true'] { box-shadow: inset 0 0 0 2px var(--w-ember); border-radius: var(--lk-radius-btn); background: var(--t-wash); }
  .w-title { font: 500 calc(26px * var(--lk-a)) / 1.12 var(--lk-display); }
  .w-meta { font-size: calc(13px * var(--lk-a)); color: var(--t-muted); }
  .mode-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .chip { min-height: 48px; padding: 10px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(14px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .warn { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-btn); background: var(--t-wash); display: flex; align-items: flex-start; gap: 8px; font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .tx { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; color: var(--t-text); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .meta a { color: var(--t-text); text-decoration: underline; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .acts button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .tx-box { display: flex; flex-direction: column; gap: 8px; }
  .tx-box summary { min-height: 48px; display: flex; align-items: center; font-weight: 700; font-size: calc(15px * var(--lk-a)); cursor: pointer; }
  .small a { min-height: 48px; min-width: 48px; display: inline-flex; align-items: center; text-decoration: underline; }
  .demo-chip { max-width: 100%; }
  .webinars :is(h1, h2, .chip, .lk-btn, .demo-chip) { overflow-wrap: anywhere; min-width: 0; }
</style>
