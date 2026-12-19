<!-- Batch 00 (12 Dec decision 1): A13 Brotherhood map panel.
     Province-level counts only. No pins, small counts hidden (config threshold marked CLINICIAN-UNSIGNED),
     opt-in men only, alphabetical order (never ranked). -->
<script lang="ts">
  import Icon from '$lib/look/Icon.svelte';
  import { MAP_CONFIG, type BrotherhoodMapSummary } from '$lib/brotherhood-map.js';

  let { summary, demoMode = false }: { summary: BrotherhoodMapSummary; demoMode?: boolean } = $props();
</script>

<section class="map-panel" aria-labelledby="a13-map-heading" data-no-pins="true">
  {#if demoMode}
    <p class="demo-tag" role="note">DEMO DATA</p>
  {/if}
  <header class="head">
    <h2 id="a13-map-heading">{MAP_CONFIG.copy.title}</h2>
    <p class="sub">{MAP_CONFIG.copy.subtitle}</p>
  </header>

  <div class="national" role="status" aria-live="polite">
    {#if summary.nationalSuppressed || summary.nationalShownCount === null}
      <p class="nat-val">{MAP_CONFIG.copy.emptyNational}</p>
    {:else}
      <p class="nat-val">About {summary.nationalShownCount} men across South Africa</p>
    {/if}
    <p class="note">
      <span class="ni" aria-hidden="true"><Icon name="info" size={16}/></span>
      <span>{MAP_CONFIG.copy.optInNote}</span>
    </p>
  </div>

  <table class="prov-table">
    <caption class="sr-only">Opted-in brotherhood counts by South African province</caption>
    <thead>
      <tr>
        <th scope="col">Province</th>
        <th scope="col">Opted-in count</th>
      </tr>
    </thead>
    <tbody>
      {#each summary.provinces as row (row.province)}
        <tr>
          <th scope="row">{row.province}</th>
          <td class:suppressed={row.suppressed}>{row.label}</td>
        </tr>
      {/each}
    </tbody>
  </table>

  <a class="help-bar" href="/help" data-sveltekit-reload>
    <span>{MAP_CONFIG.copy.helpPrompt}</span>
  </a>
</section>

<style>
  .map-panel { display: flex; flex-direction: column; gap: var(--rel-md); color: var(--t-text); }
  .demo-tag { align-self: flex-start; margin: 0; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font: 700 calc(11px * var(--lk-a)) / 1.2 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-text); }
  .head h2 { margin: 0; font: 500 calc(26px * var(--lk-a)) / 1.1 var(--lk-display); }
  .sub { margin: 6px 0 0; font-size: calc(14.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .national { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 8px; }
  .nat-val { margin: 0; font-weight: 700; font-size: calc(17px * var(--lk-a)); line-height: 1.35; }
  .note { margin: 0; display: flex; align-items: flex-start; gap: 8px; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
  .prov-table { width: 100%; border-collapse: collapse; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); overflow: hidden; }
  .prov-table th, .prov-table td { padding: 14px 16px; text-align: left; font-size: calc(14.5px * var(--lk-a)); line-height: 1.4; border-bottom: 1px solid var(--lk-hair); }
  .prov-table thead th { font: 700 calc(11px * var(--lk-a)) / 1.2 var(--lk-label); letter-spacing: 0.14em; text-transform: uppercase; color: var(--t-muted); background: var(--t-wash); }
  .prov-table tbody tr:last-child th, .prov-table tbody tr:last-child td { border-bottom: 0; }
  .prov-table td.suppressed { color: var(--t-muted); font-style: italic; }
  .help-bar { min-height: 48px; padding: 12px 16px; border-radius: var(--lk-radius-btn); background: var(--t-surface); box-shadow: inset 3px 0 0 var(--t-text), var(--lk-lift); display: flex; align-items: center; color: var(--t-text); font-weight: 600; font-size: calc(14.5px * var(--lk-a)); text-decoration: none; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
