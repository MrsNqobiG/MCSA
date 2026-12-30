<!-- G117 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<!-- ST-25 Pick your area (layout and wording first drafted by Gemini, batch 09; recovered 21 Dec 2026, G28). Kept on this
     phone only; /events reads it. The town box is gone: nothing uses a town. No GPS, nothing sent. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PowerCutNote from '$lib/look/PowerCutNote.svelte';
  import { AREA_STORAGE_KEY, PROVINCES, areaFromStorage } from '$lib/profile-settings.js';

  let province = $state('');
  let saved = $state('');
  let said = $state('');

  onMount(() => {
    try { saved = province = areaFromStorage(localStorage.getItem(AREA_STORAGE_KEY)); } catch { /* storage blocked: nothing saved */ }
  });

  function store(next: string) {
    try {
      if (next) localStorage.setItem(AREA_STORAGE_KEY, JSON.stringify({ province: next }));
      else localStorage.removeItem(AREA_STORAGE_KEY);
      saved = province = next;
      said = next ? `Saved: ${next}. Events show it first.` : 'Cleared. Events show the whole country.';
    } catch {
      said = "This phone didn't let us save that. Nothing changed.";
    }
  }
</script>

<svelte:head><title>Pick your area · Settings</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="area lk-open" data-screen-code="ST-25" data-area={saved}>
    <h1>Pick your area</h1>
    <p class="lede">Pick a province: Events shows what's near you first, and we tell you about a power cut there. It's optional. No GPS and no location tracking.</p>
    <p class="origin">{saved ? `Your area is ${saved}. You picked it.` : 'No area picked. Events show the whole country.'} It stays on this phone.</p>

    <section class="panel">
      <fieldset>
        <legend>Province</legend>
        <div class="chips">
          {#each PROVINCES as p (p)}
            <button type="button" class="chip" aria-pressed={province === p} onclick={() => (province = p)}>{p}</button>
          {/each}
        </div>
      </fieldset>
      <button type="button" class="lk-btn wide" data-action="st25.save" disabled={!province || province === saved} onclick={() => store(province)}>Save my area</button>
      {#if saved}<button type="button" class="lk-btn ghost wide" data-action="st25.clear" onclick={() => store('')}>Clear my area</button>{/if}
      <p class="said" role="status" aria-live="polite">{said}</p>
    </section>

    {#if saved}<PowerCutNote area={saved} full />{/if}

    <a class="lk-btn ghost wide" href="/events">{saved ? 'See events' : 'Not now, see all events'}</a>
    <p><a class="back" href="/?screen=settings">Back to Settings</a></p>
  </main>
</LookPage>

<style>
  .area { display: flex; flex-direction: column; gap: var(--rel-md); }
  .origin { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 14px; }
  fieldset { border: 0; padding: 0; margin: 0; }
  legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { min-height: 48px; padding: 0 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.2 var(--lk-body, system-ui, sans-serif); cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; text-decoration: underline; }
  .said { margin: 0; }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); font-weight: 700; }
</style>
