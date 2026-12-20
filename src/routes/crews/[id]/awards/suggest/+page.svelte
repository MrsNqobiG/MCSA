<!-- Batch 07 · MJ-35 Suggest an award (private) [D].
     Built with LookPage and the kit (Toaster, toast).
     Private suggestions from the human-reviewed pool (nobody sees who suggested what);
     supports crew huddle awards (Δ185) and grootman awards (?mode=grootman, Δ184).
     Reviewed 19 Dec: demo only — suggestions are not saved anywhere, and the result says so. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { REVIEWED_AWARD_POOL } from '$lib/crews-live.js';

  let { data } = $props();
  const crew = $derived(data.crew);
  const isGrootmanMode = $derived(page.url.searchParams.get('mode') === 'grootman');

  const recipients = $derived(
    isGrootmanMode
      ? ['GrootmanSipho_demo', 'GrootmanThabo_demo']
      : ['Member003_demo', 'Member005_demo']
  );

  let picks: Record<string, string> = $state({});
  let sent = $state(false);

  function choose(handle: string, award: string) {
    picks = { ...picks, [handle]: award };
  }

  function sendSuggestions(event: SubmitEvent) {
    event.preventDefault();
    sent = true;
    toast('Demo only: your suggestions were not sent.', { kind: 'info' });
  }

  // Early-tap guard (review 19 Dec): before this code runs, a tap on Send is the browser's own form send — it reloads
  // the page and his words are lost. So the send button stays disabled until mounted (tests/e2e/early-tap.spec.ts).
  let mounted = $state(false);
  onMount(() => { mounted = true; });
</script>

<svelte:head><title>Suggest awards privately · {crew.name}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="suggest" data-screen-code="MJ-35" data-mode={isGrootmanMode ? 'grootman' : 'crew'}>
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>{isGrootmanMode ? 'Suggest a grootman award' : 'Suggest huddle awards'}</h1>
    <p class="lede">
      Completely private — nobody ever sees who suggested what. Best fit is given with a fallback so everyone gets one (no winner).
    </p>

    {#if sent}
      <section class="panel highlight" role="status" aria-live="polite" data-suggestions-sent="true">
        <p class="body"><strong>Demo only: your suggestions were not sent.</strong> When this is connected, nobody will see who suggested what.</p>
        <a class="lk-btn wide" href="/crews/{crew.id}/awards">Back to huddle awards</a>
      </section>
    {:else}
      <form class="lk-form" onsubmit={sendSuggestions} novalidate>
        {#each recipients as handle (handle)}
          <section class="panel">
            <fieldset class="grp">
              <legend>@{handle}</legend>
              <div class="chips">
                {#each REVIEWED_AWARD_POOL as aw (aw)}
                  <button
                    type="button"
                    class="chip"
                    aria-pressed={picks[handle] === aw}
                    onclick={() => choose(handle, aw)}
                  >
                    {aw}
                  </button>
                {/each}
              </div>
            </fieldset>
          </section>
        {/each}

        <div class="acts">
          <button type="submit" class="lk-btn wide" data-action="mj35.send" disabled={!mounted}>
            Send my suggestions
          </button>
          <a class="lk-btn ghost wide" href="/crews/{crew.id}/awards">Skip</a>
        </div>
      </form>
    {/if}
  </main>
</LookPage>
<Toaster/>

<style>
  .suggest { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .grp { border: 0; padding: 0; margin: 0; }
  .grp legend { font-weight: 700; font-size: calc(15.5px * var(--lk-a)); padding: 0 0 8px; }
  .chips { display: flex; flex-direction: column; gap: 8px; }
  .chip { min-height: 48px; padding: 10px 12px; border: 0; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); font: 600 calc(13.5px * var(--lk-a)) / 1.3 var(--lk-body, system-ui, sans-serif); text-align: left; cursor: pointer; }
  .chip[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); font-weight: 700; }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
