<!-- Batch 07 · MJ-20 Crew merge offer [D].
     Built with LookPage and the kit (Toaster, toast).
     Nobody moves without his explicit yes; any crew size may keep running.
     Reviewed 19 Dec: demo only — the answer is not sent, and the result says so. -->
<script lang="ts">
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { DEMO_CREWS } from '$lib/crews-community.js';
  import { resolveCrewMergeChoice } from '$lib/crews-live.js';

  let { data } = $props();
  const crew = $derived(data.crew);
  const similarCrew = $derived(DEMO_CREWS.find((c) => c.id !== crew.id && !c.full) ?? DEMO_CREWS[1]);

  let outcome = $state('');

  function decide(choice: 'join' | 'stay') {
    const res = resolveCrewMergeChoice(choice);
    outcome = `Demo only: your answer was not sent. ${res.message}`;
    toast('Demo only: nothing was sent.', { kind: 'info' });
  }
</script>

<svelte:head><title>Crew merge offer · {crew.name}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="merge" data-screen-code="MJ-20">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>Join a nearby crew?</h1>
    <p class="lede">
      Your crew currently has fewer than 4 active brothers. Nobody moves without saying yes, and any crew size can keep running.
    </p>

    <section class="panel highlight">
      <p class="lk-label">Similar crew offered</p>
      <h2>{similarCrew.name}</h2>
      <p class="meta">{similarCrew.themeLabel} · {similarCrew.language} · {similarCrew.time}</p>
      <p class="meta">Guide: {similarCrew.guideType}</p>
    </section>

    {#if outcome}
      <section class="panel" role="status" aria-live="polite" data-merge-answered="true">
        <p class="body"><strong>{outcome}</strong></p>
        <a class="lk-btn wide" href="/crews/{crew.id}">Back to crew page</a>
      </section>
    {:else}
      <div class="acts">
        <button type="button" class="lk-btn wide" data-action="mj20.join" onclick={() => decide('join')}>
          Join them
        </button>
        <button type="button" class="lk-btn ghost wide" data-action="mj20.stay" onclick={() => decide('stay')}>
          Stay as we are
        </button>
      </div>
    {/if}
  </main>
</LookPage>
<Toaster/>

<style>
  .merge { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
