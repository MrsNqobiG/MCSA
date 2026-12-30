<!-- BM-27 Cast a vote and BM-28 Vote saved and results (F55), one address: a second page would add to every man's first visit.
     Course awards only. One vote in a voting period, changed freely until it closes. Courses are in alphabetical order, never by
     popularity. After the close: the course with the most votes (all of them on a tie). Never a count, never a ranking.
     No reason line yet (it needs the pre-sort every post gets: docs/plan/needs-crisis.md).
     ⟦COPY-UNREVIEWED⟧ ⟦OPEN-OPERATOR: who may vote, the dates⟧ -->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import PageState from '$lib/look/PageState.svelte';
  import { read, send } from '$lib/recovered-client';
  import type { AwardsNow } from '$lib/server/course-votes';

  let got = $state<'loading' | 'ok' | 'signed_out' | 'not_found' | 'error'>('loading');
  let now = $state<AwardsNow>({ state: 'none' }), pick = $state(''), busy = $state(false), said = $state(''), changing = $state(false), saved = $state('');
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
  const open = $derived(now.state === 'open' ? now : null);
  const mine = $derived(open?.courses.find((c) => c.id === open.mine)?.title ?? '');
  const voting = $derived(!!open && (!mine || changing));
  const say = async (id: string) => { await tick(); document.getElementById(id)?.focus(); };
  async function load() {
    got = 'loading';
    const r = await read(fetch, '/api/awards/vote');
    if (r.state === 'ok') { now = r.body.now as AwardsNow; if (now.state === 'open' && !pick) pick = now.mine ?? ''; }
    got = r.state;
  }
  async function vote(e: SubmitEvent) {
    e.preventDefault();
    if (busy || !open) return;
    if (!pick) { said = 'Pick a course first.'; return say('bm-said'); }
    busy = true; said = '';
    const r = await send(fetch, 'POST', '/api/awards/vote', { periodId: open.periodId, courseId: pick });
    busy = false;
    // the answer is enough: asking again could fail and hide a vote that was saved
    if (r.ok) { now = { ...open, mine: pick }; changing = false; saved = 'Vote saved.'; return say('bm28-said'); }
    if (r.reason === 'closed' || r.reason === 'not_a_nominee') { await load(); said = 'Voting changed while this page was open. Your vote was not saved.'; }
    else if (r.reason === 'signed_out') { got = 'signed_out'; return; }
    else said = r.reason === 'offline' ? "MCSA didn't answer, so we can't say if your vote was saved. Your pick is still here: tap Vote again when you have signal. It counts once." : r.reason === 'rate_limited' ? 'Too many tries. Wait a few minutes and try again. Your vote was not saved.' : 'That did not save. Try again.';
    await say('bm-said');
  }
  /** F154: his vote is his to take back until the close */
  async function takeBack() {
    if (busy || !open) return;
    busy = true; said = '';
    const r = await send(fetch, 'DELETE', '/api/awards/vote', { periodId: open.periodId });
    busy = false;
    if (r.ok) { now = { ...open, mine: null }; pick = ''; changing = false; saved = ''; said = 'Your vote is taken back. You can vote again until voting closes.'; }
    else if (r.reason === 'closed') { await load(); said = 'Voting closed while this page was open. Your vote stays in.'; }
    else if (r.reason === 'signed_out') { got = 'signed_out'; return; }
    else said = "MCSA didn't answer, so we can't say if your vote was taken back. Try again when you have signal.";
    await say('bm-said');
  }
  onMount(() => { void load(); });
</script>

<svelte:head><title>Course awards · Men's Conference SA</title></svelte:head>

<HelpLink/>
<LookPage>
  <main data-screen-code={voting ? 'BM-27' : 'BM-28'} data-state={got}>
    <h1 id="bm-h" tabindex="-1">{voting ? 'Vote for a course' : 'Course awards'}</h1>
    {#if got === 'ok' && now.state !== 'none'}<p class="small" data-demo role="note"><b class="lk-label">Demo data</b> These are demo courses. No expert has written or checked them yet.</p>{/if}
    <p id="bm-said" class="said" role="alert" tabindex="-1">{said}</p>
    {#if got !== 'ok'}<PageState state={got} what="the course awards" retry={load}/>
    {:else if open && voting}
      <p class="lede">One vote. It is secret, and you can change it until {day(open.closesAt)}.</p>
      <form onsubmit={vote} novalidate>
        <fieldset>
          <legend>Which course helped men most?</legend>
          {#each open.courses as c (c.id)}<label class="pick"><input type="radio" name="course" value={c.id} bind:group={pick} /> <span>{c.title}</span></label>{/each}
        </fieldset>
        <button type="submit" class="lk-btn wide" aria-disabled={busy}>{busy ? 'Saving…' : mine ? 'Change my vote' : 'Vote'}</button>
        {#if mine}<button type="button" class="lk-btn ghost wide" onclick={() => { changing = false; said = ''; pick = open.mine ?? ''; void say('bm28-said'); }}>Keep my vote</button>{/if}
      </form>
      <p class="small">Nobody sees who you voted for, and no counts are shown.</p>
    {:else if open}
      <p id="bm28-said" class="said" role="status" tabindex="-1">{saved || 'Your vote is saved.'} You voted for <b>{mine}</b>.</p>
      <p>The result shows here after voting closes on {day(open.closesAt)}. You can change your vote until then.</p>
      <button type="button" class="lk-btn ghost wide" onclick={() => { changing = true; said = ''; pick = open.mine ?? ''; void say('bm-h'); }}>Change my vote</button>
      <button type="button" class="lk-btn ghost wide" aria-disabled={busy} onclick={takeBack}>Take my vote back</button>
    {:else if now.state === 'closed'}
      <p class="small">Voting closed on {day(now.closedAt)}.</p>
      {#if now.winners.length === 1}<p>The men's pick:</p><p class="name">{now.winners[0]}</p>
      {:else if now.winners.length}<p>The men's pick is shared:</p><ul>{#each now.winners as w (w)}<li class="name">{w}</li>{/each}</ul>
      {:else if now.tooFew}<p>Too few men voted to name a course. With so few, a result would give away who voted for what.</p>
      {:else}<p>No votes came in, so no course is named.</p>{/if}
      <p class="small">No counts are shown, and nothing is ranked.</p>
    {:else}
      <p>No awards are running. When voting opens, it shows here.</p>
    {/if}
    <a class="quiet" href="/profile/awards">Back to my awards</a>
  </main>
</LookPage>

<style>
  main { display: flex; flex-direction: column; gap: var(--rel-md); }
  p, ul { margin: 0; line-height: 1.5; overflow-wrap: anywhere; }
  ul { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  form { display: flex; flex-direction: column; gap: 12px; }
  fieldset { border: 0; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  legend { font-weight: 600; padding: 0 0 8px; }
  .pick { display: flex; align-items: center; gap: 12px; min-height: 48px; }
  .pick input { width: 24px; height: 24px; flex: none; }
  .name { font: 500 calc(22px * var(--lk-a)) / 1.25 var(--lk-display); }
  .small { color: var(--t-muted); }
  .said:empty { display: none; }
  h1:focus { outline: none; }
  .said:focus { outline: 2px solid var(--t-text); outline-offset: 4px; }
  .quiet { min-height: 48px; display: inline-flex; align-items: center; color: var(--t-text); }
</style>
