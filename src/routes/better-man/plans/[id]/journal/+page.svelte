<!-- Batch 12 part 2 · BM-30 Guided goal journal (WOOP + if-then) [D], with the old N118 reflection merged in. Built by the
     Screens builder, 19 Dec 2026. Wish → Outcome → Obstacle → Plan ("If ___, then I ___") → What did you do? / What
     happened? / What did you learn? / Next step? → optional gratitude line → Save. Every prompt can be skipped. Saved
     encrypted on this phone beside the Plan (goals-store.js addPlanJournal); log-out wipes it with the Plans. Prompts are
     ⟦PRO-UNREVIEWED⟧ copy (config/plans.v0.json). Save waits for the page's code (K5/K6).
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { journalCheck } from '$lib/journal.js';
  import { MAX_WORDS } from '$lib/goals.js';
  import { addPlanJournal, loadPlanJournals } from '$lib/goals-store.js';
  import { planJournal, planIdOf, PLANS_COPY } from '$lib/plans.js';
  import { loadPlans } from '$lib/plans-client';

  const J = PLANS_COPY.journal;
  const id = $derived(planIdOf(page.params.id));
  let mounted = $state(false);
  let view = $state<'loading' | 'ready' | 'missing' | 'unavailable'>('loading');
  let title = $state('');
  let entries = $state<ReturnType<typeof planJournal>[]>([]);
  let a = $state({ wish: '', outcome: '', obstacle: '', ifPart: '', thenPart: '', did: '', happened: '', learned: '', next: '', gratitude: '' });
  let error = $state('');
  let saved = $state('');
  let saving = $state(false);
  let card = $state<ReturnType<typeof journalCheck>['card']>(null);

  async function load() {
    if (id === null) { view = 'missing'; return; }
    const r = await loadPlans();
    if (r.state !== 'ready') { view = 'unavailable'; return; }
    const row = r.rows.find((x) => x.id === id);
    if (!row) { view = 'missing'; return; }
    title = row.goal.title;
    try { entries = await loadPlanJournals(id); } catch { view = 'unavailable'; return; }
    view = 'ready';
  }
  onMount(() => { mounted = true; load(); });

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (saving || id === null) return;
    error = ''; saved = '';
    let entry;
    try { entry = planJournal(a); } catch (err) { error = (err as Error).message; return; }
    saving = true;
    try {
      const now = await loadPlans(); // G70: deleted in another tab: an entry would be kept where he can never see it
      if (now.state === 'ready' && !now.rows.some((r) => r.id === id)) { error = 'This Plan was deleted on this phone. Nothing was saved; copy your words before you leave.'; return; }
      await addPlanJournal(id, entry);
      card = journalCheck(Object.values(a).join('\n')).card; // F237, as the journal: on this phone only; never stored with the entry
      a = { wish: '', outcome: '', obstacle: '', ifPart: '', thenPart: '', did: '', happened: '', learned: '', next: '', gratitude: '' };
      entries = [entry, ...entries]; // G70: no second read: if it failed, a saved entry would be called lost
      saved = card ? 'Saved on this phone. A help card is below.' : 'Saved on this phone.';
    } catch {
      error = "This phone's private storage didn't save it. Your words are still in the boxes; try again.";
    } finally { saving = false; }
  }

  const dateOf = (at: number) => new Date(at).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
</script>

<svelte:head><title>Guided journal · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="gj lk-open" data-screen-code="BM-30">
  <h1>Guided journal</h1>
  {#if view === 'loading'}
    <p role="status" class="lk-wait">Loading…</p>
  {:else if view === 'unavailable'}
    <p role="alert"><StillClearing stores={['mcsa-goals', 'mcsa-journal']}>This phone's browser won't open its private storage, so the journal can't load here.</StillClearing></p>
  {:else if view === 'missing'}
    <p>This Plan isn't on this phone. It may have been deleted.</p>
  {:else}
    <p class="lede">For your Plan: <strong>{title}</strong>. Private, on this phone only. Never seen by a co-signer.</p>
    <p class="meta">{J.evidenceLine}</p>
  {/if}

  <!-- F119: not `hidden`: this page's own `form { display: flex }` beat it, so the boxes showed for a Plan that is not here -->
  {#if view === 'ready'}
  <form onsubmit={save} novalidate>
    <fieldset>
      <legend>WOOP</legend>
      {#each J.woop as q (q.id)}
        <label for="gj-{q.id}">{q.label}: {q.prompt}</label>
        <textarea id="gj-{q.id}" rows="2" maxlength={MAX_WORDS} bind:value={a[q.id as 'wish' | 'outcome' | 'obstacle']}></textarea>
      {/each}
      <p class="lbl">{J.ifThen.label}</p>
      <label for="gj-if">{J.ifThen.ifPrompt}</label>
      <input id="gj-if" maxlength={MAX_WORDS} bind:value={a.ifPart} autocomplete="off" />
      <label for="gj-then">{J.ifThen.thenPrompt}</label>
      <input id="gj-then" maxlength={MAX_WORDS} bind:value={a.thenPart} autocomplete="off" />
    </fieldset>
    <fieldset>
      <legend>Look back</legend>
      {#each J.reflect as q (q.id)}
        <label for="gj-{q.id}">{q.prompt}</label>
        <textarea id="gj-{q.id}" rows="2" maxlength={MAX_WORDS} bind:value={a[q.id as 'did' | 'happened' | 'learned' | 'next']}></textarea>
      {/each}
    </fieldset>
    <label for="gj-gr">{J.gratitude.prompt}</label>
    <input id="gj-gr" maxlength={MAX_WORDS} bind:value={a.gratitude} autocomplete="off" />
    {#if error}<p class="err" role="alert">{error}</p>{/if}
    <p role="status" class="ok">{saved}</p>
    <button type="submit" class="lk-btn wide" disabled={!mounted || saving}>{saving ? 'Saving…' : 'Save'}</button>
  </form>
  {#if card}
    <aside class="card" data-plain="" aria-labelledby="heavy-title">
      <p id="heavy-title" class="card-title">{card.title}</p>
      <p>{card.note}</p>
      <a href={card.href} data-sveltekit-reload>{card.helpLabel}</a>
    </aside>
  {/if}
  {/if}

  {#if view === 'ready' && entries.length}
    <section aria-labelledby="gj-past">
      <h2 id="gj-past">Earlier entries</h2>
      <ul class="past">
        {#each entries as en (en.at)}
          <li class="open-row">
            <p class="meta">{dateOf(en.at)}</p>
            <!-- F119: every answer he gave, under the words he was asked with -->
            {#each J.woop as q (q.id)}
              {@const said = en[q.id as 'wish' | 'outcome' | 'obstacle']}
              {#if said}<p><strong>{q.label}:</strong> {said}</p>{/if}
            {/each}
            {#if en.ifPart || en.thenPart}<p><strong>{J.ifThen.label}:</strong> If {en.ifPart || '…'}, then I {en.thenPart || '…'}</p>{/if}
            {#each J.reflect as q (q.id)}
              {@const said = en[q.id as 'did' | 'happened' | 'learned' | 'next']}
              {#if said}<p><strong>{q.prompt}</strong> {said}</p>{/if}
            {/each}
            {#if en.gratitude}<p><strong>Grateful for:</strong> {en.gratitude}</p>{/if}
          </li>
        {/each}
      </ul>
    </section>
  {/if}
  {#if id !== null}<p><a class="back" href="/better-man/plans/{id}">Back to the Plan</a></p>{/if}
</main>
</LookPage>

<style>
  .gj { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px; }
  h1 { font: 500 calc(30px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h2 { font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); margin: 0 0 8px; letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .lede { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  form { display: flex; flex-direction: column; gap: 10px; }
  fieldset { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  legend { font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); margin-bottom: 4px; }
  label, .lbl { font-weight: 700; font-size: calc(15px * var(--lk-a)); margin: 0; }
  .card { border: 2px solid var(--t-text); border-radius: var(--lk-radius-btn); padding: 12px 14px; font-family: system-ui, sans-serif; }
  .card p { margin: 0 0 6px; }
  .card-title { font-weight: 700; }
  .card a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--t-text); }
  input, textarea { min-height: 48px; padding: 10px 12px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; width: 100%; box-sizing: border-box; }
  .err { margin: 0; font-weight: 700; }
  .ok { margin: 0; font-weight: 700; }
  .past { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .past p { margin: 4px 0; overflow-wrap: anywhere; }
  button:disabled { cursor: wait; }
  .open-row { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); }
  .back { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
