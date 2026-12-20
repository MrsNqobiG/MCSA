<!-- Batch 07 · MJ-33 Crew goal [D].
     Built with LookPage and the kit (Toggle, Toaster, toast, Icon).
     Shared weekly crew goal: NO winner, NO Man Power (Δ131), shows "done" ticks ONLY (never "not yet").
     Reviewed 19 Dec: demo only — the tick is not saved; the week label was a made-up date and is now plain. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import Icon from '$lib/look/Icon.svelte';
  import { Toggle, Toaster, toast } from '$lib/look/kit/index.js';
  import { filterCrewGoalDoneTicks } from '$lib/crews-live.js';

  let { data } = $props();
  const crew = $derived(data.crew);
  const finished = $derived(page.url.searchParams.get('state') === 'finished');
  const icon18 = { size: 18 };

  let iDidIt = $state(false);
  let checked = $state(false);

  const reminderProps = {
    label: 'Optional reminder for this week’s goal',
    detail: 'Off by default. Neutral lock-screen text only.'
  };

  const doneView = $derived(
    filterCrewGoalDoneTicks([
      { handle: 'Member003_demo', done: true, doneAt: 'Tuesday' },
      { handle: 'Member005_demo', done: false },
      { handle: 'Member009_demo', done: true, doneAt: 'Wednesday' },
      { handle: 'You', done: iDidIt, doneAt: 'Just now' }
    ])
  );

  function markDone() {
    if (iDidIt) return;
    iDidIt = true;
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    toast(offline ? 'No signal, and this demo does not save ticks: nothing was sent.' : 'Demo only: ticked on this page, not saved.', { kind: 'info' });
  }
</script>

<svelte:head><title>Crew goal · {crew.name}</title></svelte:head>

<HelpLink/>
<LookPage>
  <main class="crew-goal" data-screen-code="MJ-33" data-shows-not-yet="false">
    <p class="lk-label demo-chip" role="note">DEMO DATA</p>
    <h1>This week's crew goal</h1>
    <p class="lede">{crew.name} · Shared goal — no winner and no Man Power (Δ131).</p>

    <section class="panel highlight" role="status" aria-live="polite">
      <p class="lk-label">This week</p>
      <p class="goal-title">15 phone-free minutes with family or a brother</p>
      {#if finished}
        <p class="body"><strong>Week complete.</strong> Solid work showing up together — no winner, everyone carries the step forward.</p>
      {:else if iDidIt}
        <p class="body" data-celebrated="true"><strong>You did it, mfethu.</strong> (Demo: shown here only, not saved.)</p>
      {:else}
        <button type="button" class="lk-btn wide" data-action="mj33.didIt" onclick={markDone}>
          <Icon name="circle-check" {...icon18}/> <span>I did it</span>
        </button>
      {/if}
    </section>

    <section class="panel" aria-labelledby="mj33-done-h">
      <h2 id="mj33-done-h">Done ticks this week</h2>
      <p class="meta">Only brothers who ticked done appear below — nobody is ever listed as "not yet".</p>
      <ul class="ticks" data-done-list="true">
        {#each doneView.doneMembers as m (m.handle)}
          <li>
            <Icon name="circle-check" {...icon18}/>
            <span><strong>{m.handle === 'You' ? 'You' : `@${m.handle}`}</strong> · {m.doneAt}</span>
          </li>
        {/each}
      </ul>
    </section>

    <section class="panel">
      <Toggle bind:checked {...reminderProps}/>
    </section>

    <p class="small"><a href="/crews/{crew.id}">Back to {crew.name}</a></p>
  </main>
</LookPage>
<Toaster/>

<style>
  .crew-goal { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo-chip { align-self: flex-start; padding: 4px 10px; border-radius: var(--lk-radius-btn); background: var(--t-wash); color: var(--t-text); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 12px; }
  .panel.highlight { box-shadow: inset 3px 0 0 var(--w-ember), var(--lk-lift); }
  .panel h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .goal-title { margin: 0; font: 500 calc(22px * var(--lk-a)) / 1.2 var(--lk-display); }
  .panel button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
  .ticks { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .ticks li { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: var(--lk-radius-btn); background: var(--t-wash); font-size: calc(14.5px * var(--lk-a)); }
</style>
