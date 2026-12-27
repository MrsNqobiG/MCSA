<!-- BM-38 · After a tool (three short questions) [D] (Screens List §3; Coping Toolkit spec §2b; Δ054, Δ058). Reviewed and
     rebuilt from Gemini batch 13, 19 Dec 2026. One question at a time: "Did that help?" → "How do you feel now?" (1–5, always
     asked) → an optional note; Skip is always one tap. Then: after the heavy-day card (?from=heavy) Help options only, never a
     booking; after "Not really", an offer to talk to a pro with "Not now" as prominent as the offer.
     F16: the tool, the time and "Did that help?" are kept encrypted on this phone (growth-store.js) for his own patterns
     (BM-41). How he feels and his note are NOT kept, and nothing at all is kept after the heavy-day card. The other offer
     triggers (a low score, frequent use) have OPEN thresholds and are not built. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer from '$lib/look/HeavyOffer.svelte';
  import { toolById, afterToolNext, HELP_RATINGS, type HelpRating } from '$lib/better-man-tools.js';
  import { keepUse } from '$lib/growth-store.js';

  const tool = $derived(toolById(page.params.id));
  const fromHeavy = $derived(page.url.searchParams.get('from') === 'heavy');
  let step = $state<1 | 2 | 3 | 4>(1);
  let helped = $state<HelpRating | ''>('');
  let note = $state('');
  /** kept once, when he gets past the first question; a phone that keeps nothing still shows the rest */
  let kept = $state<'no' | 'saving' | 'yes' | 'failed'>('no'); // 'yes' only once the phone has written it
  // Back can swap one tool for another without reopening the page: start its questions afresh
  $effect(() => { void page.url.href; step = 1; helped = ''; note = ''; kept = 'no'; });
  /** the button he used is gone after each step, so the next question takes the focus */
  async function go(n: 2 | 3 | 4) { step = n; await tick(); document.getElementById('q' + n)?.focus(); }
  async function first(r: HelpRating | '') {
    helped = r; void go(2);
    if (fromHeavy || !tool || kept === 'saving' || kept === 'yes') return;
    kept = 'saving';
    try { await keepUse(tool.id, r || undefined, Date.now()); kept = 'yes'; } catch { kept = 'failed'; }
  }
  const next = $derived(afterToolNext({ helped, fromHeavy }));
</script>

<svelte:head><title>After the tool · Tools</title></svelte:head>

<HelpLink />
<LookPage>
<main class="after" data-screen-code="BM-38" data-kept={kept}>
  <h1>Well done for pausing.</h1>
  <p class="meta">{tool ? tool.name + '. ' : ''}{fromHeavy ? 'Nothing you answer here is kept.' : kept === 'failed' ? "Your phone wouldn't keep that answer. Nothing was sent." : 'Whether it helped is kept on this phone, for you only. How you feel and your note are not kept.'}</p>

  {#if step === 1}
    <section class="panel" aria-labelledby="q1">
      <h2 id="q1">Did that help?</h2>
      <div class="row">
        {#each HELP_RATINGS as r (r)}
          <button type="button" class="lk-btn sm ghost" onclick={() => first(r)}>{r}</button>
        {/each}
      </div>
      <button type="button" class="lk-btn ghost" onclick={() => first('')}>Skip</button>
    </section>
  {:else if step === 2}
    <section class="panel" aria-labelledby="q2">
      <h2 id="q2" tabindex="-1">How do you feel now?</h2>
      <p class="meta">1 is heavy, 5 is steady.</p>
      <div class="row">
        {#each [1, 2, 3, 4, 5] as n (n)}
          <button type="button" class="lk-btn sm ghost" onclick={() => go(3)}>{n}</button>
        {/each}
      </div>
      <button type="button" class="lk-btn ghost" onclick={() => go(3)}>Skip</button>
    </section>
  {:else if step === 3}
    <section class="panel" aria-labelledby="q3">
      <h2 id="q3" tabindex="-1">Anything you want to note? (optional)</h2>
      <label class="vh" for="after-note">Your note</label>
      <textarea id="after-note" rows="3" maxlength="240" bind:value={note}></textarea>
      <HeavyOffer text={note} verb={null}/>
      <button type="button" class="lk-btn wide" onclick={() => go(4)}>Next</button>
      <button type="button" class="lk-btn ghost wide" onclick={() => { note = ''; go(4); }}>Skip</button>
    </section>
  {:else}
    {#if next !== 'help_options'}<HeavyOffer text={note} verb={null}/>{/if}<!-- F237: his note is gone; the way to help is not -->
    <section class="panel" data-next={next}>
      {#if next === 'help_options'}
        <h2 id="q4" tabindex="-1">Help is here if you want it</h2>
        <a class="lk-btn wide" href="/help" data-sveltekit-reload>Open the help numbers</a>
        <a class="lk-btn ghost wide" href="/better-man/tools">Back to tools</a>
      {:else if next === 'pro_offer'}
        <h2 id="q4" tabindex="-1">Want to talk it through with a pro?</h2>
        <div class="grid2">
          <a class="lk-btn" href="/better-man/pros">Find a pro</a>
          <a class="lk-btn" href="/better-man/tools">Not now</a>
        </div>
      {:else}
        <h2 id="q4" tabindex="-1">Carry on when you're ready.</h2>
        <a class="lk-btn wide" href="/better-man/tools">Back to tools</a>
        {#if helped === 'Yes' && tool}<p class="meta"><a href="/bookings/share?tool={encodeURIComponent(tool.id)}">Share how it went</a></p>{/if}
      {/if}
      {#if kept === 'yes'}<p class="meta"><a href="/better-man/tools/patterns">See my patterns</a></p>{/if}
    </section>
  {/if}
</main>
</LookPage>

<style>
  .after { display: flex; flex-direction: column; gap: var(--rel-md); }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 10px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); }
  .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .meta a { display: inline-flex; align-items: center; min-height: 48px; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
