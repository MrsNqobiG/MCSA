<!-- N113 Phone mode [D]. Rewritten 19 Dec 2026 from a Gemini draft (batch 11): Gemini's page saved its own key
     ('mcsa.phone-mode.v1', ids best/offline/battery) that nothing in the app reads, so a switch changed nothing. This page
     uses the app's real mode (src/lib/phone-mode.js through $lib/look/mode.svelte.js, the same switch as Settings S1):
     the words, trade-offs and "Coming" lines are that module's, so nothing here claims a behaviour that is not built. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { MODES, type ModeId } from '$lib/phone-mode.js';
  import { look, mixed } from '$lib/look/mode.svelte.js';
  import ModeSheet from '$lib/look/ModeSheet.svelte';

  let said = $state(''), to = $state<ModeId | null>(null);
  function pick(id: ModeId) { said = ''; to = look.mode !== id || mixed() ? id : null; }
  function done(words: string, moved = false) {
    const id = words ? look.mode : to;
    to = null; said = words;
    if (!moved) setTimeout(() => document.querySelector<HTMLElement>(`[data-mode-pick="${id}"]`)?.focus()); // the button he pressed is gone
  }
</script>

<svelte:head><title>Phone mode · Settings</title><meta name="description" content="Choose how Men's Conference SA runs on your phone: best experience, offline-ready or battery saver. Help works in every mode." /></svelte:head>

<HelpLink/>
<LookPage>
  <main class="phone-mode" data-screen-code="N113" data-mode={look.mode}>
    <h1>Phone mode</h1>
    <p class="note" role="note">Help always works, in every mode.</p>

    <div class="modes" role="radiogroup" aria-label="Phone mode">
      {#each MODES as m (m.id)}
        <button type="button" class="mode-card" role="radio" aria-checked={look.mode === m.id && !mixed()} data-mode-pick={m.id} onclick={() => pick(m.id)}>
          <span class="m-head">{m.name}</span>
          <span class="m-line">{m.gets}</span>
          <span class="m-line">{m.tradeOff}</span>
          {#if m.coming}<span class="m-line">{m.coming}</span>{/if}
        </button>
      {/each}
    </div>
    {#if mixed()}<p class="note" data-mix>Your mix: you changed parts of {MODES.find((m) => m.id === look.mode)?.name}.</p>{/if}
    {#if to}<ModeSheet {to} {done} />{/if}
    <p class="said" role="status" aria-live="polite">{said}</p>
    <p><a class="back" href="/settings/phone-mode/mix">Fine-tune my mode</a></p>

    <p><a class="back" href="/settings/low-battery">Is my battery low?</a></p>
    <p><a class="back" href="/better-man/downloads">Pictures kept on this phone</a></p>
    <p><a class="back" href="/?screen=settings" data-sveltekit-reload>Back to Settings</a></p>
  </main>
</LookPage>

<style>
  .phone-mode { display: flex; flex-direction: column; gap: var(--rel-md); }
  .note { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .modes { display: flex; flex-direction: column; gap: 12px; }
  .mode-card { min-height: 48px; padding: 16px; border: 0; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); color: var(--t-text); text-align: left; display: flex; flex-direction: column; gap: 6px; cursor: pointer; font: inherit; }
  .mode-card[aria-checked='true'] { box-shadow: inset 0 0 0 2px var(--w-ember), var(--lk-lift); background: var(--t-wash); }
  .mode-card[aria-checked='true'] .m-head::after { content: ' · chosen'; }
  .m-head { font-weight: 700; font-size: calc(16px * var(--lk-a)); line-height: 1.25; }
  .m-line { font-size: calc(14px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .said { margin: 0; font-size: calc(14px * var(--lk-a)); min-height: 1em; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); text-decoration: underline; }
</style>
