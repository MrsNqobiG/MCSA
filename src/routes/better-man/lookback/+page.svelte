<!-- N93 · Weekly look-back [D] (Screens List §3; Δ095, Δ123). Reviewed and rebuilt from Gemini batch 13, 19 Dec 2026.
     The first two questions of the reflection pattern ("What did you do?" · "What happened?") → Save / Skip. Answers are kept
     ENCRYPTED on this phone in his journal (journal-store.js: one entry per answered question, the question as its prompt),
     so he sees them again in /journal. Gemini's version kept them in plain localStorage (rule 9). No Man Power here. The
     same on-phone heavy-words check as the journal may show him a help card; nothing is sent, flagged or read by anyone.
     Save waits for the page's code (K5/K6 early-tap guard). F16: his week at a glance, counted on this phone from what
     is already there, and "already done this week". A missed week says nothing. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { journalCheck } from '$lib/journal.js';
  import { addEntry } from '$lib/journal-store.js';
  import { dayOf, daysShowedUp, lookedBack, weekStart } from '$lib/goals.js';
  import { addLookBack, loadGoals } from '$lib/goals-store.js';
  import { loadDone } from '$lib/courses-store.js';
  import { loadGrowth } from '$lib/growth-store.js';

  const Q1 = 'What did you do this week?';
  const Q2 = 'What happened?';
  let didWhat = $state('');
  let happened = $state('');
  let saving = $state(false);
  let saved = $state(false);
  let status = $state('');
  let card = $state<ReturnType<typeof journalCheck>['card']>(null);
  let already = $state(false);
  let week = $state<string[] | null>(null);
  const count = (n: number, one: string, many: string) => (n ? [`${n} ${n === 1 ? one : many}`] : []);
  let shown = Date.now(); // the week on the screen: saving just after midnight still belongs to it
  let store = $state<'opening' | 'ready' | 'unavailable'>('opening');
  let kept = $state<string[]>([]); // questions already in the journal, so a second try never writes one twice
  async function load() {
    const now = Date.now(), from = weekStart(now), since = dayOf(from);
    shown = now;
    try {
      const [goals, lessons, growth] = await Promise.all([loadGoals(), loadDone(), loadGrowth()]);
      already = lookedBack(goals.lastLookBack, now);
      const thisWeek = goals.goals.map((g) => ({ ...g.goal, log: g.goal.log.filter((l) => l.day >= since) }));
      week = [
        ...count(daysShowedUp(thisWeek), 'day you showed up for a Plan', 'days you showed up for a Plan'),
        ...count(lessons.filter((d) => d.at >= from).length, 'lesson finished', 'lessons finished'),
        ...count(growth.uses.filter((u) => u.at >= from).length, 'time you used a tool', 'times you used a tool'),
        ...count(new Set(growth.solos.flatMap((c) => c.days.filter((d) => d >= since))).size, 'day on a solo challenge', 'days on a solo challenge')
      ];
      store = 'ready';
    } catch { week = null; store = 'unavailable'; }
  }
  onMount(() => {
    load();
    // back in a new week: show that week, unless he is in the middle of writing about the last one
    const again = () => { if (document.visibilityState === 'visible' && weekStart(Date.now()) !== weekStart(shown) && !didWhat && !happened && !saved) load(); };
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  });

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (saving) return;
    const answers = [[Q1, didWhat], [Q2, happened]].filter(([, a]) => a.trim());
    if (!answers.length) { status = 'Answer one of the two, or skip it this week.'; return; }
    saving = true;
    try {
      for (const [prompt, text] of answers) if (!kept.includes(prompt)) { await addEntry({ prompt, text }); kept.push(prompt); }
      await addLookBack({ day: dayOf(shown) }).catch(() => {}); // only so Sunday does not ask again
      card = journalCheck(answers.map(([, a]) => a).join(' ')).card; // on this phone only; never stored
      saved = true;
      status = 'Saved on this phone, in your journal.';
    } catch {
      status = kept.length ? 'Your first answer is in your journal. The second is not saved yet. Try again.' : "Couldn't save on this phone. Your words are still in the boxes.";
    } finally { saving = false; }
    if (saved) { await tick(); document.getElementById(card ? 'heavy-title' : 'lb-said')?.focus(); } // the button he used is gone
  }
</script>

<svelte:head><title>Weekly look-back · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="lookback" data-screen-code="N93" data-state={store} data-saved={saved ? 'true' : 'false'}>
  <h1>Weekly look-back</h1>
  <p class="lede">Two quiet questions about your week. Kept on this phone, encrypted. Only you see them.</p>

  {#if week?.length}
    <section class="week" aria-labelledby="week-h"><h2 id="week-h">Your week</h2><ul>{#each week as w (w)}<li>{w}</li>{/each}</ul></section>
  {/if}
  {#if store === 'unavailable'}<p><StillClearing stores={['mcsa-goals', 'mcsa-courses', 'mcsa-growth']}>This browser won't let the app keep anything on the phone (private browsing can do this), so a look-back can't be saved here.</StillClearing></p>{/if}
  {#if already && !saved}<p>You've already looked back this week. You can add more if you want to.</p>{/if}
  {#if !saved && store !== 'unavailable'}
    <form onsubmit={save} novalidate>
      <label for="lb-did">{Q1}</label>
      <textarea id="lb-did" rows="3" maxlength="300" readonly={kept.includes(Q1)} bind:value={didWhat}></textarea>
      <label for="lb-happened">{Q2}</label>
      <textarea id="lb-happened" rows="3" maxlength="300" bind:value={happened}></textarea>
      <button type="submit" class="lk-btn wide" disabled={store !== 'ready' || saving}>{saving ? 'Saving…' : 'Save on this phone'}</button>
      <a class="lk-btn ghost wide" href="/better-man">Skip this week</a>
    </form>
  {/if}

  <p id="lb-said" tabindex="-1" class="status" role="status" aria-live="polite">{status}</p>

  {#if card}
    <aside class="card" data-plain="" aria-labelledby="heavy-title">
      <p id="heavy-title" tabindex="-1" class="card-title">{card.title}</p>
      <p>{card.note}</p>
      <a href={card.href} data-sveltekit-reload>{card.helpLabel}</a>
    </aside>
  {/if}

  {#if saved}
    <div class="acts">
      <a class="lk-btn wide" href="/journal">Open my journal</a>
      <a class="lk-btn ghost wide" href="/better-man/plans">My plans</a>
    </div>
  {/if}
</main>
</LookPage>

<style>
  .lookback { display: flex; flex-direction: column; gap: var(--rel-md); }
  .lede { margin: 0; }
  .week ul { margin: 8px 0 0; padding-left: 20px; font-size: calc(16px * var(--lk-a)); line-height: 1.6; }
  form { display: flex; flex-direction: column; gap: 10px; }
  label { font-weight: 700; font-size: calc(15px * var(--lk-a)); }
  textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 10px; border: 1.5px solid var(--t-line); border-radius: var(--lk-radius-btn); background: var(--t-surface); color: var(--t-text); }
  .status { margin: 0; min-height: 1.2em; font-weight: 600; }
  .card { border: 2px solid var(--t-text); border-radius: var(--lk-radius-btn); padding: 12px 14px; font-family: system-ui, sans-serif; }
  .card p { margin: 0 0 6px; }
  .card-title { font-weight: 700; }
  .card a { display: inline-flex; align-items: center; min-height: 48px; font-weight: 700; color: var(--t-text); }
  .acts { display: flex; flex-direction: column; gap: var(--rel-xs); }
  button:disabled { cursor: wait; }
</style>
