<!-- Batch 06 · MJ-16 Rally confirm (author yes/no) & active Rally card [D].
     Built with LookPage + kit (Toaster, toast, Icon).
     Author's explicit yes opens the rally; "Not now" ends quietly; author can close the rally any time.
     Reviewed 19 Dec: demo only — no rally is opened or backed from here, and the words say so. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { POSTS_RALLY_WINS, resolveRallyConsent } from '$lib/posts-rally-wins.js';

  const copy = POSTS_RALLY_WINS.mj16;
  const icon16 = { size: 16 };
  const initialMode = $derived(page.url.searchParams.get('mode') === 'live' ? 'live' : 'consent');
  const handle = $derived(
    (page.url.searchParams.get('handle') ?? 'Member001_demo').trim().slice(0, 24) || 'Member001_demo'
  );

  let rallyState: 'consent' | 'live' | 'declined' | 'closed' = $state('consent');
  let hydratedMode = '';
  let pickedBacking = $state('');

  $effect(() => {
    if (initialMode !== hydratedMode) {
      hydratedMode = initialMode;
      rallyState = initialMode;
    }
  });

  function decide(choice: 'yes' | 'no') {
    const res = resolveRallyConsent(choice);
    rallyState = res.active ? 'live' : 'declined';
    toast(res.active ? 'Demo only: no rally was really opened.' : copy.declinedNotice, { kind: 'info' });
  }

  function backHim(line: string) {
    pickedBacking = line;
    toast(`Demo only: nothing was sent to @${handle}.`, { kind: 'info' });
  }

  function closeRally() {
    rallyState = 'closed';
  }
</script>

<svelte:head><title>{rallyState === 'live' ? copy.liveTitle : copy.consentTitle} · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="rally-conf" data-screen-code="MJ-16" data-rally-state={rallyState}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    {#if rallyState === 'consent'}
      <h1>{copy.consentTitle}</h1>
      <p class="lede">{copy.consentLead}</p>
      <section class="panel highlight">
        <div class="acts">
          <button type="button" class="lk-btn wide" data-action="mj16.yes" onclick={() => decide('yes')}>
            {copy.yesLabel}
          </button>
          <button type="button" class="lk-btn ghost wide" data-action="mj16.no" onclick={() => decide('no')}>
            {copy.noLabel}
          </button>
        </div>
      </section>
    {:else if rallyState === 'declined'}
      <h1>{copy.consentTitle}</h1>
      <section class="panel" role="status" aria-live="polite">
        <p><strong>{copy.declinedNotice}</strong></p>
        <a class="lk-btn wide" href="/?screen=home">Back to Majita</a>
      </section>
    {:else if rallyState === 'closed'}
      <h1>{copy.liveTitle}</h1>
      <section class="panel" role="status" aria-live="polite">
        <p><strong>{copy.closedNotice}</strong></p>
        <a class="lk-btn wide" href="/?screen=home">Back to Majita</a>
      </section>
    {:else}
      <h1>{copy.liveTitle}</h1>
      <p class="lede">{copy.liveLead.replace('{handle}', handle)}</p>

      <section class="panel highlight" aria-label="Back this brother">
        <div class="acts">
          {#each copy.backingOptions as opt (opt)}
            <button
              type="button"
              class="chip"
              aria-pressed={pickedBacking === opt}
              onclick={() => backHim(opt)}
            >
              <Icon name="heart-handshake" {...icon16}/> <span>{opt}</span>
            </button>
          {/each}
        </div>
        {#if pickedBacking}
          <p class="status" role="status" aria-live="polite">Demo, not sent: “{pickedBacking}”</p>
        {/if}
      </section>

      <button type="button" class="lk-btn ghost wide" data-action="mj16.close" onclick={closeRally}>
        {copy.closeLabel}
      </button>
    {/if}
  </main>
</LookPage>
<Toaster/>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .rally-conf { display: flex; flex-direction: column; gap: var(--rel-md); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel p { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.45; }
  .acts { display: flex; flex-direction: column; gap: 8px; }
  .chip { min-height: 50px; padding: 10px 14px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(14.5px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); display: inline-flex; align-items: center; gap: 8px; cursor: pointer; text-align: left; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  .status { font-weight: 700; }
</style>
