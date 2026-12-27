<!-- BM-03 · Lesson complete [D] (Screens List §3). Reviewed and rebuilt from Gemini batch 12, 19 Dec 2026.
     "Done. Sharp." → "Did that help?" (C24; optional) → on applicable lessons "Put it to work this week?" → N115 → next lesson.
     F14: the lesson is ticked, and his answer and "see it again" are kept, on this phone only. Group totals of "Did that
     help?" need the de-identified store and are not built.
     G112 (docs/design/fire-2026-12-25): open, without cards; only the look changed. -->
<script lang="ts">
  import StillClearing from '$lib/StillClearing.svelte';
  import { onMount, tick } from 'svelte';
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { BETTER_MAN_CORE, courseById, lessonOf, nextLesson } from '$lib/better-man-core.js';

  const course = $derived(courseById(page.params.id));
  const lesson = $derived(course ? lessonOf(course, page.url.searchParams.get('lesson')) : null);
  const next = $derived(course && lesson ? nextLesson(course, lesson.id) : null);
  const ANSWERS = ['Yes', 'A bit', 'Not really'] as const;
  import { markDone, noteOn, loadDone, againAt, AGAIN_DAYS, type Done } from '$lib/courses-store.js';
  let kept = $state<'loading' | 'yes' | 'not' | 'no'>('loading');
  let helped = $state('');
  let again = $state(false);
  let said = $state('');
  async function open() {
    if (!course || !lesson) return;
    try {
      const d = (await loadDone()).find((x) => x.course === course.id && x.lesson === lesson.id);
      helped = d?.helped ?? '';
      again = (d?.again ?? 0) > Date.now();
      kept = d ? 'yes' : 'not';
    } catch { kept = 'no'; }
  }
  onMount(open);
  async function tickIt() {
    if (!course || !lesson) return;
    try { await markDone(course.id, lesson.id, Date.now()); } catch { kept = 'no'; return; }
    await open();
    await tick();
    document.getElementById('done-h')?.focus();
  }
  async function note(change: Partial<Done>, ok: string) {
    if (!course || !lesson) return false;
    try { await noteOn(course.id, lesson.id, change); said = ok; return true; }
    catch { said = "Couldn't keep that on this phone. Nothing changed."; return false; }
  }
  async function answer(a: string) { if (await note({ helped: a }, 'Thanks. Kept on this phone only.')) helped = a; }
  async function seeAgain() {
    const on = !again;
    if (await note({ again: on ? againAt(Date.now()) : undefined }, on ? `It will be at the top of Courses in ${AGAIN_DAYS} days.` : "It won't be shown again.")) again = on;
  }
</script>

<svelte:head><title>Lesson done · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="lesson-done lk-open" data-screen-code="BM-03">
  <h1 id="done-h" tabindex="-1">{!lesson ? 'Lesson not found' : kept === 'loading' ? lesson.title : kept === 'not' ? 'Not finished yet' : 'Done. Sharp.'}</h1>
  {#if !course || !lesson}
    <p class="lede">That lesson isn't here. <a href="/better-man/courses">See all courses</a>.</p>
  {:else}
    <p class="lede">{lesson.title} · {course.title}</p>
    {#if kept === 'not'}<button type="button" class="lk-btn wide" onclick={tickIt}>Mark it as finished</button>{/if}
    {#if kept === 'no'}<p role="alert"><StillClearing stores={['mcsa-courses']}>This browser won't let the app keep anything on the phone, so this lesson can't be ticked. You can carry on.</StillClearing></p>{/if}

    <section class="panel" aria-labelledby="c24-h">
      <h2 id="c24-h">Did that help? (optional)</h2>
      <div class="row" role="group" aria-labelledby="c24-h">
        {#each ANSWERS as a (a)}
          <button type="button" class="lk-btn sm ghost" aria-pressed={helped === a} disabled={kept !== 'yes'} onclick={() => answer(a)}>{a}</button>
        {/each}
      </div>
      {#if kept === 'yes'}<button type="button" class="lk-btn sm ghost" aria-pressed={again} onclick={seeAgain}>Show me this again in a few days</button>{/if}
      <p class="meta" role="status">{said}</p>
    </section>

    {#if lesson.applicable}
      <section class="panel" aria-labelledby="work-h">
        <h2 id="work-h">Put it to work this week?</h2>
        <div class="row">
          <a class="lk-btn" href="/better-man/plans/from-lesson?course={encodeURIComponent(course.id)}&lesson={encodeURIComponent(lesson.id)}">Yes, start a Plan</a>
          <a class="lk-btn ghost" href={next ? `/better-man/courses/${encodeURIComponent(course.id)}/lesson/${encodeURIComponent(next.id)}` : `/better-man/courses/${encodeURIComponent(course.id)}/finished`}>Not now</a>
        </div>
      </section>
    {/if}

    <p class="meta">{BETTER_MAN_CORE.manPowerNote}</p>
    {#if next}
      <a class="lk-btn wide" href="/better-man/courses/{encodeURIComponent(course.id)}/lesson/{encodeURIComponent(next.id)}">Next lesson: {next.title}</a>
    {:else}
      <a class="lk-btn wide" href="/better-man/courses/{encodeURIComponent(course.id)}/finished">Finish the course</a>
    {/if}
  {/if}
</main>
</LookPage>

<style>
  .lesson-done { display: flex; flex-direction: column; gap: var(--rel-md); }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); letter-spacing: 0; text-transform: none; color: var(--t-ink); }
  .lede { margin: 0; }
  .panel { padding: 20px 0 8px; border-top: 1px solid var(--lk-hair); display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .lk-btn[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
