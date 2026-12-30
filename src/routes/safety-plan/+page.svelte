<!-- N24 My safety plan and HP-19, one step of it (F152). Kept encrypted on this phone only (operator, 25 Dec 2026): no request is made
     from this page. The help lines are always on it, from the list kept with the app, whatever he has filled in. Our own words,
     ⟦CLINICIAN-UNSIGNED⟧; not the Stanley-Brown template. Nothing here checks, scores or passes on what he writes. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import ReadAloud from '$lib/look/ReadAloud.svelte';
  import PlainNumbersBlock from '$lib/components/PlainNumbersBlock.svelte';
  import { keepDraft, loadPlan, MAX, saveStep, STEPS, wipePlan, type Plan } from '$lib/safety-plan-store.js';

  let view = $state<'loading' | 'ready' | 'unavailable'>('loading');
  let plan = $state<Plan>({ steps: {}, drafts: {}, unreadable: 0 });
  let at = $state<number | null>(null); // the step he is writing; null: the whole plan
  let text = $state(''), status = $state(''), saving = $state(false), confirming = $state(false), leaving = $state(false);
  let box = $state<HTMLTextAreaElement>();
  const step = $derived(at === null ? null : STEPS[at]);
  const filled = $derived(STEPS.filter((s) => plan.steps[s.key]).length);
  const aloud = $derived(STEPS.flatMap((s) => (plan.steps[s.key] ? [s.title, plan.steps[s.key]] : [])));

  async function load() { try { plan = await loadPlan(); view = 'ready'; } catch { view = 'unavailable'; } }
  const say = async (s: string) => { status = ''; await tick(); status = s; };
  const focusId = async (id: string) => { await tick(); document.getElementById(id)?.focus(); };

  // his unsaved words: kept a moment after he stops typing, when the screen is hidden, and when he leaves the step
  let timer: ReturnType<typeof setTimeout> | undefined, running: Promise<void> = Promise.resolve(), keptText = '';
  function keepNow(): Promise<void> {
    clearTimeout(timer);
    if (!step || saving || text === keptText) return running;
    const words = (keptText = text);
    return (running = keepDraft(step.key, words).catch(() => { if (keptText === words) keptText = '\u0000'; })); // refused: his words are still in the box, and Save says so
  }
  const typed = () => { status = ''; clearTimeout(timer); timer = setTimeout(() => void keepNow(), 300); };

  onMount(() => {
    void load();
    const away = () => { if (document.visibilityState === 'hidden') void keepNow(); };
    document.addEventListener('visibilitychange', away);
    return () => { document.removeEventListener('visibilitychange', away); void keepNow(); };
  });

  async function open(i: number) {
    await keepNow(); await load();
    if (view !== 'ready') return;
    const k = STEPS[i].key;
    at = i; status = ''; confirming = false;
    text = keptText = plan.drafts[k] ?? plan.steps[k] ?? '';
    if (plan.drafts[k] !== undefined) status = "These are words you didn't save last time.";
    await focusId('sp-title');
  }
  async function close() {
    const was = at;
    await keepNow(); await load();
    at = null; status = '';
    await focusId(was === null ? 'sp-title' : `sp-edit-${was}`);
  }
  async function save(next: boolean) {
    if (saving || at === null) return;
    const i = at;
    saving = true; clearTimeout(timer);
    const job = (async () => { await running; await saveStep(STEPS[i].key, text); })();
    running = job.catch(() => {}); // "Leave now" waits for this one too
    try {
      await job; keptText = text; saving = false;
      await load();
      if (next && i < STEPS.length - 1) await open(i + 1); else await close();
      await say('Saved on this phone.');
    } catch { saving = false; await say("Couldn't save on this phone. Your words are still in the box."); box?.focus(); }
  }
  async function remove() {
    const gone = await wipePlan();
    confirming = false; await load();
    await say(gone ? 'Your plan is deleted from this phone.' : "Couldn't delete your plan. Close the app's other tabs and try again. Nothing was deleted.");
    await focusId('sp-title');
  }
  /** as in the journal (F150): off the screen first, then his words are waited for, 2 seconds at most */
  async function leave() {
    leaving = true;
    (document.activeElement as HTMLElement | null)?.blur();
    globalThis.speechSynthesis?.cancel();
    await Promise.race([running.then(keepNow), new Promise((r) => setTimeout(r, 2000))]);
    location.replace('/');
  }
</script>

<svelte:head><title>{leaving ? '' : 'My safety plan · '}Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="plan" class:leaving data-screen-code={step ? 'HP-19' : 'N24'} data-state={view}>
  <div class="top">
    <h1 id="sp-title" tabindex="-1">{step ? step.title : 'My safety plan'}</h1>
    <button type="button" class="lk-btn ghost sm" onclick={leave}>Leave now</button>
  </div>
  {#if view === 'loading'}<p role="status">Opening your plan on this phone…</p>
  {:else if view === 'unavailable'}
    <p role="alert"><StillClearing stores={['mcsa-safety-plan']}>This browser won't let the app keep anything on the phone (private browsing can do this), so your plan can't open here. The help lines below still work.</StillClearing></p>
  {:else if step && at !== null}
    <p class="small">Step {at + 1} of {STEPS.length}. Fill in what you can. You can leave it blank.</p>
    <form onsubmit={(e) => { e.preventDefault(); void save(true); }}>
      <label for="sp-text">{step.prompt}</label>
      <textarea id="sp-text" rows="6" maxlength={MAX} bind:this={box} bind:value={text} oninput={typed} readonly={saving} aria-describedby="sp-status"></textarea>
      <button class="lk-btn wide" disabled={saving}>{saving ? 'Saving…' : at < STEPS.length - 1 ? 'Save, then the next step' : 'Save'}</button>
      {#if at < STEPS.length - 1}<button type="button" class="lk-btn wide ghost" disabled={saving} onclick={() => save(false)}>Save and close</button>{/if}
      <button type="button" class="lk-btn wide ghost" disabled={saving} onclick={close}>Back to my plan</button>
    </form>
    <p id="sp-status" class="status" role="status">{status}</p>
  {:else}
    <p>For a hard day: what you know about yourself, in your own words, ready before you need it.</p>
    <p class="small">Only on this phone, encrypted. Nobody at MCSA sees it, and nobody is alerted by what you write here. Logging out deletes it.</p>
    <p id="sp-status" class="status" role="status">{status}</p>
    {#if plan.unreadable}<p>An older plan could not be opened on this phone.</p>{/if}
    {#if !filled}<p><b>Make your plan, one small step at a time.</b> A good day is a good day to do it.</p>
    {:else}
      <ReadAloud lines={aloud} label="Read my plan aloud" />
      <p class="small">People near you can hear it.</p>
    {/if}
    <ol>
      {#each STEPS as s, i (s.key)}
        <li class="lk-card lk-pad" data-step={s.key}>
          <h2>{s.title}</h2>
          {#if plan.steps[s.key]}<p class="his">{plan.steps[s.key]}</p>{:else}<p class="small">Not filled in yet.</p>{/if}
          {#if plan.drafts[s.key] !== undefined}<p class="small">You have words here you didn't save.</p>{/if}
          <button type="button" class="lk-btn ghost sm" id="sp-edit-{i}" aria-label="{plan.steps[s.key] ? 'Change' : 'Fill in'}: {s.title}" onclick={() => open(i)}>{plan.steps[s.key] ? 'Change' : 'Fill in'}</button>
        </li>
      {/each}
    </ol>
  {/if}

  {#if !step || step.key === 'pros'}
    <section class="lines" data-plain="" aria-label="Help lines"><PlainNumbersBlock heading="Call or message a help line" showCopy={false} /></section>
  {/if}

  {#if view === 'ready' && !step}
    {#if filled || Object.keys(plan.drafts).length}
      {#if confirming}
        <p id="sp-sure" tabindex="-1">Delete your whole plan from this phone? It can't be brought back.</p>
        <button type="button" class="lk-btn wide ghost" onclick={remove}>Yes, delete my plan</button>
        <button type="button" class="lk-btn wide" onclick={() => { confirming = false; void focusId('sp-delete'); }}>Keep it</button>
      {:else}
        <button type="button" class="lk-btn wide ghost" id="sp-delete" onclick={() => { confirming = true; void focusId('sp-sure'); }}>Delete my plan</button>
      {/if}
    {/if}
    <p class="links"><a href="/">Back to the app</a> <a href="/tools">Tools</a> <a href="/journal">Journal</a></p>
  {/if}
</main>
</LookPage>

<style>
  .leaving, .leaving :global(*) { visibility: hidden !important; transition: none !important; animation: none !important; }
  .plan, form { display: flex; flex-direction: column; gap: 14px; }
  .top { display: flex; align-items: end; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .top .lk-btn, li .lk-btn { width: auto; align-self: flex-start; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); overflow-wrap: anywhere; }
  .small { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .status { font-weight: 700; }
  .status:empty { display: none; }
  label { font-weight: 700; font-size: calc(16px * var(--lk-a)); }
  ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  li { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  li h2 { margin: 0; }
  .his { white-space: pre-wrap; }
  .lines { border: 2px solid var(--t-text); border-radius: 3px; padding: 12px 14px; background: var(--t-surface); color: var(--t-text); font-family: system-ui, sans-serif; } /* help: plain */
  .links { display: flex; flex-wrap: wrap; gap: 4px 20px; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
