<!-- X-10 (F248): a power cut in the area he picked (ST-25). The area never leaves the phone: every cut comes, and the phone picks his.
     `full`: also say so when there is none, or when we could not look. ⟦COPY-UNREVIEWED⟧ -->
<script lang="ts">
  import { untrack } from 'svelte';
  import { WHEN } from '$lib/sa-time';
  import type { SoonCut } from '$lib/server/power-cuts';
  let { area, full = false }: { area: string; full?: boolean } = $props();
  let got = $state<SoonCut[] | null | 'down'>(null);
  let asked = ''; // one try for each area he picks, also when it failed
  $effect(() => {
    if (!area || asked === area || Array.isArray(untrack(() => got))) return;
    asked = area; got = null;
    fetch('/api/power-cuts', { signal: AbortSignal.timeout(8000) }).then(async (r) => { got = r.ok ? ((await r.json()) as { cuts: SoonCut[] }).cuts : 'down'; }).catch(() => { got = 'down'; });
  });
  const HEARD = { company: 'The power company says so.', municipality: 'The municipality says so.', person: 'Somebody told us, so it may be wrong.' };
  const mine = $derived(Array.isArray(got) ? got.filter((c) => c.province === null || c.province === area) : []);
</script>

{#if area && (mine.length || full)}
  <section class="cut" aria-labelledby="cut-h" data-screen-code="X-10">
    <h2 id="cut-h">Power cuts near you</h2>
    {#each mine as c (c.from + c.province)}<p>{Date.parse(c.from) <= Date.now() ? 'There is a power cut now' : 'A power cut is planned'} in {c.province ?? 'the whole country'}: {WHEN.format(new Date(c.from))} to {WHEN.format(new Date(c.to))}. {HEARD[c.heard]}</p>{/each}
    {#if mine.length}<p>Charge your phone before it starts. <a href="/help" data-sveltekit-reload>The help numbers</a> open on this phone with no signal.</p><p class="meta">You picked {area} as your area. It stays on this phone. <a href="/settings/area">Change it</a></p>
    {:else if got === null}<p class="meta">Looking…</p>
    {:else if got === 'down'}<p class="meta">We could not look just now. Open this page again when you have signal.</p>
    {:else}<p class="meta">We know of none in {area} for the next two days. There can be one we were not told about.</p>{/if}
  </section>
{/if}

<style>
  .cut { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; overflow-wrap: anywhere; }
  .meta { font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); }
  a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); font-weight: 700; }
</style>
