<!-- Batch 07 · MJ-19 Crew charter and small-group privacy [D charter; P privacy note].
     Built with LookPage and the kit (Toaster, toast, Icon).
     Welcome card shows in crew ONLY if he chose to share it (Δ067).
     Reviewed 19 Dec: demo only — joining is not saved anywhere, so the page is labelled demo and the join says so;
     the "saved on this phone" offline claim was removed (nothing was queued). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { CREWS_COMMUNITY, DEMO_CREWS, validateCharterJoin } from '$lib/crews-community.js';

  const cfg = CREWS_COMMUNITY.crews;
  const lockProps = { name: 'lock', size: 18 };
  const crewId = $derived(page.url.searchParams.get('crew') ?? DEMO_CREWS[0].id);
  const crew = $derived(DEMO_CREWS.find((c) => c.id === crewId) ?? DEMO_CREWS[0]);

  // G54: a tap before this code runs did nothing, so nothing here can be pressed until it works
  let ready = $state(false);
  onMount(() => { ready = true; });
  let shareCard = $state(false);
  let queued = $state(false);

  async function agreeAndJoin() {
    const check = validateCharterJoin({ crewId: crew.id, agreed: true, sharedWelcomeCard: shareCard });
    if (!check.ok) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      queued = true;
      toast('No signal: nothing was sent.', { kind: 'info' });
      return;
    }
    toast(`Demo only: you did not really join ${crew.name}. Showing the crew page preview.`, { kind: 'info' });
    await goto(`/crews/${encodeURIComponent(crew.id)}`);
  }
</script>

<svelte:head><title>Crew charter · {crew.name}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="charter" data-screen-code="MJ-19">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{crew.name}</h1>
    <p class="lede">Guided by: <strong>{crew.guideHandle}</strong> ({crew.guideType})</p>

    <section class="panel" aria-labelledby="mj19-rules-h">
      <h2 id="mj19-rules-h">Crew charter</h2>
      <ol class="rules">
        {#each cfg.charterRules as rule (rule)}
          <li>{rule}</li>
        {/each}
      </ol>
    </section>

    <p class="privacy" role="note">
      <span class="ni" aria-hidden="true"><Icon {...lockProps}/></span>
      <span>{cfg.privacyNote}</span>
    </p>

    <label class="card-opt">
      <input type="checkbox" bind:checked={shareCard}/>
      <span>Show my welcome card inside this crew (optional — off by default).</span><!-- Δ067 -->
    </label>

    {#if queued}
      <p class="status" role="status">No signal: nothing was sent. Try again when you have signal.</p>
    {/if}

    <div class="acts">
      <button type="button" class="lk-btn wide" data-action="mj19.join" disabled={!ready} onclick={agreeAndJoin}>
        I agree, join
      </button>
      <a class="lk-btn ghost wide" href="/crews">Not now</a>
    </div>
  </main>
</LookPage>
<Toaster/>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .charter { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .rules { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .privacy { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; }
  .ni { flex: none; margin-top: 2px; color: var(--t-accent); }
  .card-opt { display: flex; gap: 10px; align-items: flex-start; min-height: 48px; font-size: calc(14px * var(--lk-a)); line-height: 1.45; cursor: pointer; }
  .card-opt input { width: 22px; height: 22px; flex: none; margin-top: 2px; accent-color: var(--t-text); }
  .status { margin: 0; font-weight: 700; font-size: calc(14.5px * var(--lk-a)); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
