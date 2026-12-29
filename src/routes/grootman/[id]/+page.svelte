<!-- N53 · one of his men (L433, F159): what he shows on his profile and the Wins wall, and the goals he chose to share with this grootman.
     A goal is answered on its own page (N117). -->
<script lang="ts">
  import { STANDS, daysWord } from '$lib/goal-news';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { page } from '$app/state';
  import { FMT_DAY, WHEN, dayOf } from '$lib/sa-time';
  let { data } = $props();
  const about = $derived([data.him.languages.length ? `Speaks ${data.him.languages.join(', ')}` : '', data.him.province ?? ''].filter(Boolean).join(' · '));
</script>

<svelte:head><title>{data.handle} · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="man" data-screen-code="N53">
  <h1>{data.handle}</h1>
  <p class="meta">Together since {FMT_DAY.format(new Date(data.him.since))}{about ? ` · ${about}` : ''}</p>
  {#if data.plan}<p class="stand">{data.plan.accepted ? 'You talk' : data.plan.mine ? 'You suggested' : 'He suggested'} {WHEN.format(new Date(data.plan.at))}</p>{/if}
  {#if data.tasks}<p class="stand">{data.tasks === 1 ? 'He is busy with 1 task from you' : `He is busy with ${data.tasks} tasks from you`}</p>{/if}
  {#if data.weekly.length}
    <h2 class="part">He asked for a weekly check-in</h2>
    <ul class="asked">{#each data.weekly as w}<li>He started a Plan on {dayOf(w.startedOn)}. {w.days === 1 ? '1 day' : `${w.days} days`} ticked so far.</li>{/each}</ul>
    <p>That is all he chose to show you. Ask him how it goes, once a week, in your own words. A week without a tick is no failure.</p>
  {/if}
  <h2 class="part">His goals</h2>
  <p>The goals he chose to share with you. You can co-sign one, suggest a line, or step aside. You can't change or stop his goal: it's his.</p>
  {#if data.shares.length === 0}
    <p role="status">Nothing to co-sign. When he shares a goal, it shows here.</p>
  {:else}
    <ul>
      {#each data.shares as s (s.shareId)}
        <li class="lk-card lk-pad">
          <h2><a href="/grootman/{page.params.id}/cosign/{s.shareId}" data-sveltekit-preload-data="off">{s.title}</a></h2>
          <p>{s.step}</p>
          <p class="meta">{s.daysShowedUp === 1 ? '1 day' : `${s.daysShowedUp} days`} he showed up when he shared it</p>
          {#if s.news}<p class="meta">Since then: {STANDS[s.news.stands].him} {daysWord(s.news.days)}.</p>{/if}
          <p class="stand">{s.signed ? 'You co-signed' : s.suggested ? 'You suggested a tweak' : 'Waiting for you'}</p>
        </li>
      {/each}
    </ul>
  {/if}
  <a class="lk-btn wide ghost" href="/grootman/check-in/{page.params.id}" data-sveltekit-preload-data="off">Plan a time to talk</a>
  <a class="lk-btn wide ghost" href="/grootman/task/{page.params.id}" data-sveltekit-preload-data="off">Set him a task</a>
  {#if data.him.canWrite}<a class="lk-btn wide ghost" href="/messages/ask?handle={encodeURIComponent(data.handle ?? '')}" data-sveltekit-reload>Message him</a>{/if}
  {#if data.him.wins.length}
    <h2 class="part">His wins</h2>
    <p>The newest he put on the Wins wall.</p>
    <ul>{#each data.him.wins as w (w.id)}<li class="lk-card lk-pad" data-win><p>{w.body}</p><p class="meta">{FMT_DAY.format(new Date(w.at))}</p></li>{/each}</ul>
    <p class="back"><a href="/wins">The Wins wall</a></p>
  {/if}
  <p>You see only what he shows. If you're worried he is not safe, <a class="line" href="/help" data-sveltekit-reload>open the help options</a></p>
  <p>Was it a hard one? <a class="line" href="/grootman/heavy">There is support for you too</a></p>
  <p class="back"><a href="/grootman">Your men</a></p>
</main>
</LookPage>

<style>
  .man { display: flex; flex-direction: column; gap: 14px; }
  h1, h2, p { overflow-wrap: anywhere; }
  p { margin: 0; font-size: calc(16px * var(--lk-a)); }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .asked { list-style: disc; padding-left: 1.2em; }
  .asked li { display: list-item; font-size: calc(16px * var(--lk-a)); }
  li { margin: 0; display: flex; flex-direction: column; gap: 6px; }
  h2 { margin: 0; font: 500 calc(24px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; }
  h2 a { display: flex; align-items: center; min-height: 48px; color: var(--t-ink); }
  .meta { color: var(--t-muted); font-size: calc(14px * var(--lk-a)); }
  .stand { font-weight: 700; }
  .line { display: flex; align-items: center; min-height: 48px; }
  .back a { display: inline-flex; align-items: center; min-height: 48px; }
</style>
