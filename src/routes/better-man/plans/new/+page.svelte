<!-- Batch 12 part 2 · N92 Start a Plan (goal + if-then step) [D]. Built by the Screens builder, 19 Dec 2026. Theme → his
     goal in his own words or a starter → next tiny step "When ___, I will ___." → reminder none (he can set one on the Plan's page, F48) → who sees
     it: only me → Start. Saved encrypted on this phone (goals-store.js); starts at once; then offers the guided journal
     (BM-30) and a co-signer (N116) on the Plan's own page. Start is disabled until the page's code has loaded (K5/K6:
     an early tap must never reload and lose his words). -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import HeavyOffer, { carryHelp } from '$lib/look/HeavyOffer.svelte';
  import { THEMES, newGoal, MAX_WORDS } from '$lib/goals.js';
  import { addGoal } from '$lib/goals-store.js';
  import { loadPlans } from '$lib/plans-client';

  let mounted = $state(false);
  let from = $state(''), first = $state(false);
  onMount(() => { mounted = true; from = page.state.planFrom ?? ''; if (page.state.planTitle) form.title = page.state.planTitle.slice(0, MAX_WORDS);
    // F172: a starter of ours, by its place in the list; never words from the address
    const [id, i] = (page.url.searchParams.get('start') ?? '').split('.'), t = THEMES.find((x) => x.id === id), s = t?.starters[Number(i)]; if (t && s) { form.theme = t.id; form.title = s; }
    // F447 (N98): asked at his first goal, while the box is empty; the first Plan he starts ends it, so nothing is kept about it
    if (!form.title) void loadPlans().then((r) => { first = r.state === 'ready' && !r.rows.length; }); });
  let form = $state({ theme: '', title: '', when: '', will: '' });
  let error = $state('');
  let saving = $state(false);
  const theme = $derived(THEMES.find((t) => t.id === form.theme));
  const words = $derived(`${form.title}\n${form.when}\n${form.will}`);

  async function start(e: SubmitEvent) {
    e.preventDefault();
    if (saving) return;
    error = '';
    let goal;
    try { goal = newGoal(form); } catch (err) { error = (err as Error).message; return; }
    saving = true;
    try {
      const id = await addGoal(goal);
      carryHelp(words);
      await goto(`/better-man/plans/${id}?started=1`);
    } catch {
      error = "This phone's private storage didn't save it. Nothing was kept; try again.";
    } finally { saving = false; }
  }
</script>

<svelte:head><title>Start a Plan · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="new" data-screen-code="N92">
  <h1>Start a Plan</h1>
  <p class="lede">One goal, one tiny next step. It stays on this phone, encrypted. Only you see it unless you choose to share it.</p>

  {#if from}<p>From the lesson <strong>{from}</strong>.</p>{/if}
  {#if first}<p>Your first one. <a href="/profile/aims">Pick what you are working towards</a>, and we suggest a goal. Or write your own below.</p>{/if}
  <form onsubmit={start} novalidate>
    <fieldset>
      <legend>Theme</legend>
      {#each THEMES as t (t.id)}
        <label class="pick"><input type="radio" name="theme" value={t.id} bind:group={form.theme} /> <span>{t.name}</span></label>
      {/each}
    </fieldset>
    {#if theme?.note}<p class="meta">{theme.note}</p>{/if}

    <label for="pn-title">Your goal, in your own words</label>
    <input id="pn-title" maxlength={MAX_WORDS} bind:value={form.title} autocomplete="off" />
    {#if theme}
      <p class="meta">Or start from one of these:</p>
      <div class="starters">
        {#each theme.starters as s (s)}
          <button type="button" class="lk-btn ghost sm" aria-pressed={form.title === s} onclick={() => (form.title = s)}>{s}</button>
        {/each}
      </div>
    {/if}

    <fieldset>
      <legend>Next tiny step</legend>
      <label for="pn-when">When…</label>
      <input id="pn-when" maxlength={MAX_WORDS} bind:value={form.when} placeholder="after supper on weekdays" autocomplete="off" />
      <label for="pn-will">I will…</label>
      <input id="pn-will" maxlength={MAX_WORDS} bind:value={form.will} placeholder="walk for 10 minutes" autocomplete="off" />
    </fieldset>

    <HeavyOffer text={words} verb={null}/>
    <p class="meta">No reminder unless you want one. You can set it once the Plan has started.</p>
    <p class="meta">Who sees it: only you.</p>

    {#if error}<p class="err" role="alert">{error}</p>{/if}
    <button type="submit" class="lk-btn wide" disabled={!mounted || saving}>{saving ? 'Starting…' : 'Start'}</button>
  </form>
  <p><a href="/better-man/plans">Back to My plans</a></p>
</main>
</LookPage>

<style>
  .new { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px; }
  h1 { font: 500 calc(32px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  .lede { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  form { display: flex; flex-direction: column; gap: 10px; }
  fieldset { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  legend, label { font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  .pick { display: flex; align-items: center; gap: 10px; min-height: 48px; font-weight: 600; }
  .pick input { width: 24px; height: 24px; }
  input:not([type='radio']) { min-height: 48px; padding: 0 12px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; width: 100%; box-sizing: border-box; }
  .starters { display: flex; flex-wrap: wrap; gap: 8px; }
  .starters button { text-align: left; white-space: normal; }
  .starters button[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .err { margin: 0; font-weight: 700; }
  button:disabled { cursor: wait; }
</style>
