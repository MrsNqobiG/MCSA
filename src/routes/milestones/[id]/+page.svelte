<!-- Batch 04 · N101 First milestone / Milestone card + share [D] (shared with §3).
     Built with LookPage and the kit (Toaster, toast, Icon).
     Small calm celebration (C41), real wins only (Δ003), never after help (Δ005),
     zero extra Man Power (Δ123), outside share card omits handle and adds zero tracking (H13).
     Reviewed 19 Dec: sharing to the crew or the Wins wall has no endpoint yet, so those say nothing was posted; only
     "outside" really works (his phone's own share sheet or the clipboard). -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { ONBOARDING_P2 } from '$lib/onboarding-part2.js';
  import { buildMilestoneShareText } from '$lib/do-over-milestones.js';

  let { data } = $props();
  const milestone = $derived(data.milestone);
  const copy = ONBOARDING_P2.n101;
  const starProps = { name: 'star', size: 28 };
  const shareIconProps = { name: 'share-2', size: 18 };
  const from = $derived(page.url.searchParams.get('from') ?? '');
  const blocked = $derived(from === 'help' || from === 'crisis' || from === 'heavy-checkin');

  let destination: 'crew' | 'wins' | 'outside' = $state('crew');
  let status = $state('');

  async function shareMilestone() {
    const res = buildMilestoneShareText({ milestoneId: milestone.id, destination, from });
    if (!res.ok) return;
    const shareText = res.text ?? `${milestone.title} — Men's Conference SA.`;

    if (destination !== 'outside') {
      toast('Not connected yet: nothing was posted to your crew or the Wins wall.', { kind: 'info' });
      return;
    }
    // say only what really happened (as /welcome/card does)
    try {
      if (navigator.share) {
        await navigator.share({ title: milestone.title, text: shareText });
        status = 'Shared from your phone. MCSA posted nothing.';
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareText);
        status = 'Text copied. MCSA posted nothing.';
      } else status = 'This phone could not share or copy. Nothing was shared.';
    } catch {
      status = 'Nothing was shared.'; // he closed the share sheet, or the phone refused
    }
  }
</script>

<svelte:head><title>{milestone.title} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="milestone" data-screen-code="N101" data-blocked={blocked ? 'true' : 'false'}>
    <p class="lk-label demo-chip" role="note">DEMO · a sample, not something you did</p>
    {#if blocked}
      <h1>{copy.title}</h1>
      <section class="panel" role="status">
        <p>{copy.blockedFromHelpNote}</p>
        <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help card</a>
      </section>
    {:else}
      <section class="card" aria-live="polite">
        <span class="badge" aria-hidden="true"><Icon {...starProps}/></span>
        <p class="lk-label">{copy.title}</p>
        <h1>{milestone.title}</h1>
        <p class="body">{milestone.line}</p>
        <p class="meta">{copy.noManPowerNote}</p>
      </section>

      <section class="panel" aria-labelledby="n101-share-h">
        <h2 id="n101-share-h">{copy.shareHeading}</h2>
        <p class="meta">{copy.shareLead}</p>

        <fieldset class="dests">
          <legend>Where to share</legend>
          {#each copy.shareDestinations as d (d.value)}
            <button
              type="button"
              class="opt"
              aria-pressed={destination === d.value}
              onclick={() => { destination = d.value as 'crew' | 'wins' | 'outside'; status = ''; }}
            >
              {d.label}
            </button>
          {/each}
        </fieldset>

        <div class="acts">
          <button type="button" class="lk-btn wide" data-action="n101.share" onclick={shareMilestone}>
            <Icon {...shareIconProps}/> <span>{copy.shareLabel}</span>
          </button>
          <a class="lk-btn ghost wide" href="/?screen=home">{copy.closeLabel}</a>
        </div>

        <p class="status" role="status" aria-live="polite">{status}</p>
      </section>
    {/if}
  </main>
</LookPage>
<Toaster/>

<style>
  .milestone { display: flex; flex-direction: column; gap: var(--rel-md); }
  .card { padding: 24px 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
  .badge { width: 56px; height: 56px; border-radius: 50%; background: var(--t-wash); color: var(--w-ember); display: grid; place-items: center; }
  .body { margin: 0; font-size: calc(15.5px * var(--lk-a)); line-height: 1.5; color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .dests { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
  .dests legend { font-weight: 700; font-size: calc(14.5px * var(--lk-a)); padding: 0 0 6px; }
  .opt { min-height: 48px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(14px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); text-align: left; cursor: pointer; }
  .opt[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  .acts button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .status { margin: 0; font-size: calc(14.5px * var(--lk-a)); font-weight: 700; }
</style>
