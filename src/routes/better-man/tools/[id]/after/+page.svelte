<!-- BM-38 · After a tool (three short questions) [D] (Screens List §3; Coping Toolkit spec §2b; Δ054, Δ058). Reviewed and
     rebuilt from Gemini batch 13, 19 Dec 2026. One question at a time: "Did that help?" → "How do you feel now?" (1–5, always
     asked) → an optional note; Skip is always one tap. Then: after the heavy-day card (?from=heavy) Help options only, never a
     booking; after "Not really", an offer to talk to a pro with "Not now" as prominent as the offer.
     NOTHING IS KEPT: the spec says the answers are saved on his phone, but "how do you feel now" is wellbeing data and the
     only encrypted stores (private-store.js) are the journal's and the goals'. Gemini wrote them to plain localStorage
     (rule 9), so the save was removed and the page says so. The other offer triggers (a low score, frequent use) have OPEN
     thresholds and are not built. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { toolById, afterToolNext, HELP_RATINGS, type HelpRating } from '$lib/better-man-tools.js';

  const tool = $derived(toolById(page.params.id));
  const fromHeavy = $derived(page.url.searchParams.get('from') === 'heavy');
  let step = $state<1 | 2 | 3 | 4>(1);
  let helped = $state<HelpRating | ''>('');
  let feeling = $state<number | null>(null);
  let note = $state('');
  const next = $derived(afterToolNext({ helped, fromHeavy }));
</script>

<svelte:head><title>After the tool · Tools</title></svelte:head>

<HelpLink />
<LookPage>
<main class="after" data-screen-code="BM-38">
  <h1>Well done for pausing.</h1>
  <p class="meta">{tool ? tool.name + '. ' : ''}Your answers stay on this screen only: keeping them on your phone isn't built yet.</p>

  {#if step === 1}
    <section class="panel" aria-labelledby="q1">
      <h2 id="q1">Did that help?</h2>
      <div class="row">
        {#each HELP_RATINGS as r (r)}
          <button type="button" class="lk-btn sm ghost" onclick={() => { helped = r; step = 2; }}>{r}</button>
        {/each}
      </div>
      <button type="button" class="lk-btn ghost" onclick={() => (step = 2)}>Skip</button>
    </section>
  {:else if step === 2}
    <section class="panel" aria-labelledby="q2">
      <h2 id="q2">How do you feel now?</h2>
      <p class="meta">1 is heavy, 5 is steady.</p>
      <div class="row">
        {#each [1, 2, 3, 4, 5] as n (n)}
          <button type="button" class="lk-btn sm ghost" onclick={() => { feeling = n; step = 3; }}>{n}</button>
        {/each}
      </div>
      <button type="button" class="lk-btn ghost" onclick={() => (step = 3)}>Skip</button>
    </section>
  {:else if step === 3}
    <section class="panel" aria-labelledby="q3">
      <h2 id="q3">Anything you want to note? (optional)</h2>
      <label class="sr-only" for="after-note">Your note</label>
      <textarea id="after-note" rows="3" maxlength="240" bind:value={note}></textarea>
      <button type="button" class="lk-btn wide" onclick={() => (step = 4)}>Next</button>
      <button type="button" class="lk-btn ghost wide" onclick={() => { note = ''; step = 4; }}>Skip</button>
    </section>
  {:else}
    <section class="panel" role="status" aria-live="polite" data-next={next}>
      {#if next === 'help_options'}
        <h2>Help is here if you want it</h2>
        <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help numbers</a>
        <a class="lk-btn ghost wide" href="/better-man/tools">Back to tools</a>
      {:else if next === 'pro_offer'}
        <h2>Want to talk it through with a pro?</h2>
        <div class="grid2">
          <a class="lk-btn" href="/better-man/pros">Find a pro</a>
          <a class="lk-btn" href="/better-man/tools">Not now</a>
        </div>
      {:else}
        <h2>Carry on when you're ready.</h2>
        <a class="lk-btn wide" href="/better-man/tools">Back to tools</a>
      {/if}
      {#if feeling !== null}<p class="meta">You said {feeling} of 5. It isn't kept.</p>{/if}
    </section>
  {/if}
</main>
</LookPage>

<style>
  .after { display: flex; flex-direction: column; gap: var(--rel-md); }
  h1 { margin: 0; }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 10px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); }
  /* F7 (screens fix, 20 Dec): the codebase's one visually-hidden class (was a private ".vh"), so the 1.4.12 text-spacing
     check knows this text is meant to be off-screen */
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
