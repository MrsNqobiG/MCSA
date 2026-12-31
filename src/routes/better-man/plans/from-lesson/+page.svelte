<!-- N115 · Start a Plan from a lesson [D] (Screens List §3; Δ032, Δ033, Δ091). Reviewed and rebuilt from Gemini batch 12,
     19 Dec 2026. Lesson name → a suggested goal from the course's template (DEMO: no pro has signed one yet) → his edit →
     "When ___, I will ___." → only me → Start. Saved encrypted on this phone as one of his goals (goals.js newGoal +
     goals-store.js addGoal); it starts at once, then offers the guided journal (BM-30) and a co-signer (N116) with the
     Plan's numeric id. Start waits for the page's code (K5/K6 early-tap guard). Nothing is sent. -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { THEMES, newGoal, ifThen, MAX_WORDS } from '$lib/goals.js';
  import { addGoal } from '$lib/goals-store.js';
  import { journalCheck } from '$lib/journal.js';
  import { BETTER_MAN_CORE, courseById, lessonOf, templatesFor, templateGoalInput } from '$lib/better-man-core.js';

  const course = $derived(courseById(page.url.searchParams.get('course')));
  const lesson = $derived(course ? lessonOf(course, page.url.searchParams.get('lesson')) : null);
  const templates = $derived(templatesFor(course?.id));

  let mounted = $state(false);
  onMount(() => { mounted = true; });

  let picked = $state('');
  let form = $state({ theme: '', title: '', when: '', will: '' });
  let error = $state('');
  let saving = $state(false);
  let savedId = $state<number | null>(null);
  let card = $state<ReturnType<typeof journalCheck>['card']>(null);

  function pick(t: (typeof templates)[number]) {
    picked = t.id;
    form = templateGoalInput(t);
    error = '';
  }

  async function start(e: SubmitEvent) {
    e.preventDefault();
    if (saving) return;
    error = '';
    let goal;
    try { goal = newGoal(form); } catch (err) { error = (err as Error).message; return; }
    saving = true;
    try {
      savedId = await addGoal(goal);
      card = journalCheck(`${goal.title} ${goal.step.when} ${goal.step.will}`).card; // on this phone only; never stored
    } catch {
      error = "This phone's private storage didn't save it. Nothing was kept; try again.";
    } finally { saving = false; }
  }
</script>

<svelte:head><title>Start a Plan from a lesson · Men's Conference SA</title><meta name="description" content="Put a lesson to work this week: pick a goal, choose one tiny next step, and keep it on your phone." /></svelte:head>

<HelpLink />
<LookPage>
<main class="from-lesson" data-screen-code="N115" data-saved={savedId === null ? 'false' : 'true'}>
  <h1>Put it to work this week</h1>
  {#if course}
    <p class="lede">From <strong>{course.title}</strong>{#if lesson}: {lesson.title}{/if}.</p>
  {:else}
    <p class="lede">Pick a goal for this week. You can also <a href="/better-man/plans/new">write your own Plan</a>.</p>
  {/if}

  {#if savedId !== null}
    <section class="panel" role="status" aria-live="polite">
      <p><strong>Your Plan has started.</strong> It's saved on this phone, encrypted. Only you see it.</p>
      <p class="meta">{form.title} · {ifThen({ when: form.when, will: form.will })}</p>
      {#if card}
        <aside class="card" data-plain="" aria-labelledby="heavy-title">
          <p id="heavy-title" class="card-title">{card.title}</p>
          <p>{card.note}</p>
          <a href={card.href} data-sveltekit-reload>{card.helpLabel}</a>
        </aside>
      {/if}
      <a class="lk-btn wide" href="/better-man/plans/{savedId}">Open my Plan</a>
      <a class="lk-btn ghost wide" href="/better-man/plans/{savedId}/journal">Think it through: the guided goal journal</a>
      <a class="lk-btn ghost wide" href="/better-man/plans/cosign/choose?plan={savedId}">Ask someone to co-sign (optional)</a>
    </section>
  {:else}
    {#if templates.length}
      <section aria-labelledby="tpl-h">
        <h2 id="tpl-h">A suggested goal</h2>
        <p class="meta">{BETTER_MAN_CORE.templateNote}</p>
        <div class="tpls">
          {#each templates as t (t.id)}
            <button type="button" class="tpl" aria-pressed={picked === t.id} onclick={() => pick(t)}>
              <strong>{t.title}</strong>
              <span>{ifThen({ when: t.when, will: t.will })}</span>
            </button>
          {/each}
        </div>
      </section>
    {/if}

    <form onsubmit={start} novalidate>
      <fieldset>
        <legend>Theme</legend>
        {#each THEMES as t (t.id)}
          <label class="pick"><input type="radio" name="theme" value={t.id} bind:group={form.theme} /> <span>{t.name}</span></label>
        {/each}
      </fieldset>

      <label for="fl-title">Your goal, in your own words</label>
      <input id="fl-title" maxlength={MAX_WORDS} bind:value={form.title} autocomplete="off" />

      <fieldset>
        <legend>Next tiny step</legend>
        <label for="fl-when">When…</label>
        <input id="fl-when" maxlength={MAX_WORDS} bind:value={form.when} autocomplete="off" />
        <label for="fl-will">I will…</label>
        <input id="fl-will" maxlength={MAX_WORDS} bind:value={form.will} autocomplete="off" />
      </fieldset>

      <p class="meta">Who sees it: only you. Reminders: none for now.</p>
      {#if error}<p class="err" role="alert">{error}</p>{/if}
      <button type="submit" class="lk-btn wide" disabled={!mounted || saving}>{saving ? 'Starting…' : 'Start'}</button>
    </form>
  {/if}

  <p class="links"><a href="/better-man/plans">My plans</a> <a href="/better-man">Better Man</a></p>
</main>
</LookPage>

<style>
  .from-lesson { display: flex; flex-direction: column; gap: var(--rel-md); padding: 16px; }
  h1 { font: 500 calc(32px * var(--lk-a)) / 1.05 var(--lk-display); margin: 0; }
  h2 { font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); margin: 0 0 6px; letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .lede { margin: 0; font-size: calc(15px * var(--lk-a)); line-height: 1.5; }
  .panel { display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); }
  .panel p { margin: 0; }
  .tpls { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
  .tpl { display: flex; flex-direction: column; gap: 4px; min-height: 48px; padding: 12px 14px; text-align: left; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; cursor: pointer; }
  .tpl[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  .tpl span { font-size: calc(13.5px * var(--lk-a)); }
  form { display: flex; flex-direction: column; gap: 10px; }
  fieldset { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  legend, label { font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  .pick { display: flex; align-items: center; gap: 10px; min-height: 48px; font-weight: 600; }
  .pick input { width: 24px; height: 24px; }
  input:not([type='radio']) { min-height: 48px; padding: 0 12px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); font: inherit; width: 100%; box-sizing: border-box; }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); line-height: 1.45; color: var(--t-muted); }
  .err { margin: 0; font-weight: 700; }
  .card { border: 2px solid var(--t-text); border-radius: var(--lk-radius-btn); padding: 12px 14px; font-family: system-ui, sans-serif; }
  .card-title { font-weight: 700; }
  .card a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--t-text); }
  .links { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; color: var(--t-text); }
  button:disabled { cursor: wait; }
</style>
