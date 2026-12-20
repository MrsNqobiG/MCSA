<!-- Batch 07 · MJ-21 Leave or move crew [D].
     Built with LookPage and the kit (Toaster, toast).
     Leaving is silent and as easy as joining; warm H7 wording; handles post-block reassurance (?blocked=1).
     Reviewed 19 Dec: demo only — no crew store exists, so the page is labelled and the result says nothing changed. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { Toaster, toast } from '$lib/look/kit/index.js';
  import { resolveCrewLeaveAction } from '$lib/crews-live.js';

  let { data } = $props();
  const crew = $derived(data.crew);
  const afterBlock = $derived(page.url.searchParams.get('blocked') === '1');

  let doneMessage = $state('');

  function pick(action: 'leave' | 'move') {
    const res = resolveCrewLeaveAction(action);
    doneMessage = `Demo only: nothing changed. When this is connected: ${res.message}`;
    toast('Demo only: nothing was sent.', { kind: 'info' });
  }
</script>

<svelte:head><title>Leave or move crew · {crew.name}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="leave-crew" data-screen-code="MJ-21">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>Leave or move crew</h1>
    <p class="lede">Leaving a crew is just as easy as joining. Nobody is told why, and there is never any pressure.</p>

    {#if afterBlock}
      <p class="notice" role="note" data-after-block="true">
        That brother's messages are already hidden from you inside {crew.name}, so the crew can carry on if you want to stay — or you can leave or move below.
      </p>
    {/if}

    {#if doneMessage}
      <section class="panel highlight" role="status" aria-live="polite" data-leave-done="true">
        <p class="body"><strong>{doneMessage}</strong></p>
        <a class="lk-btn wide" href="/crews">Back to Crews home</a>
      </section>
    {:else}
      <section class="panel">
        <div class="acts">
          <button type="button" class="lk-btn wide" data-action="mj21.leave" onclick={() => pick('leave')}>
            Leave the crew (silent)
          </button>
          <button type="button" class="lk-btn ghost wide" data-action="mj21.move" onclick={() => pick('move')}>
            Ask the guide to move me
          </button>
          <a class="lk-btn ghost wide" href="/crews/{crew.id}">Stay in {crew.name}</a>
        </div>
      </section>
    {/if}
  </main>
</LookPage>
<Toaster/>

<style>
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .leave-crew { display: flex; flex-direction: column; gap: var(--rel-md); }
  .notice { margin: 0; padding: 12px 14px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-size: calc(14px * var(--lk-a)); line-height: 1.45; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
</style>
