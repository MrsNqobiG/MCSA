<!-- MS-21 Appeal outcome (Gemini batch 08, reviewed 19 Dec 2026). DEMO ONLY: no appeal can be sent yet (MS-20 is not
     connected), so this shows what each outcome will look like, chosen by ?state=pending|reversed|upheld, under a visible
     demo label. The outcome always comes with a plain reason. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';

  const OUTCOMES = {
    pending: { headline: 'Waiting for a second moderator', reason: 'A moderator who did not make the first decision will look at it.' },
    reversed: { headline: 'Decision reversed', reason: 'A second moderator read the whole conversation and undid the decision.' },
    upheld: { headline: 'Decision kept', reason: 'A second moderator read the whole conversation and agreed the room rule applied. Help is not affected.' }
  } as const;
  type Outcome = keyof typeof OUTCOMES;

  const which = $derived.by((): Outcome => {
    const s = page.url.searchParams.get('state');
    return s === 'reversed' || s === 'upheld' ? s : 'pending';
  });
  const outcome = $derived(OUTCOMES[which]);
</script>

<svelte:head><title>Appeal outcome · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
  <main class="appeal-out" data-screen-code="MS-21" data-outcome={which}>
    <p class="demo" role="note">Demo data: an example outcome. No real appeal exists yet.</p>
    <h1>Appeal outcome</h1>
    <section class="panel" aria-live="polite">
      <p class="headline">{outcome.headline}</p>
      <p class="body">{outcome.reason}</p>
    </section>
    <a class="lk-btn ghost wide" href="/">Back to the start</a>
  </main>
</LookPage>

<style>
  .appeal-out { display: flex; flex-direction: column; gap: var(--rel-md); }
  .demo { margin: 0; padding: 8px 12px; border-radius: var(--lk-radius-card); background: var(--t-wash); font-weight: 700; font-size: calc(13.5px * var(--lk-a)); }
  .panel { padding: 18px; border-radius: var(--lk-radius-card); background: var(--t-surface); display: flex; flex-direction: column; gap: 10px; }
  .headline { margin: 0; font: 500 calc(22px * var(--lk-a)) / 1.2 var(--lk-display); }
  .body { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
</style>
