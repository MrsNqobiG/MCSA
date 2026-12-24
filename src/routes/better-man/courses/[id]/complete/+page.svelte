<!-- BM-03 · Lesson complete [D] (Screens List §3). Reviewed and rebuilt from Gemini batch 12, 19 Dec 2026.
     "Done. Sharp." → "Did that help?" (C24; optional) → on applicable lessons "Put it to work this week?" → N115 → next lesson.
     Removed on review: the "Thanks, kept anonymous" toast (nothing is sent: group totals are not built), the "come back in a
     few days" button (nothing schedules it) and the "+5 Man Power" line (Man Power is not connected); each is said plainly. -->
<script lang="ts">
  import { page } from '$app/state';
  import HelpLink from '$lib/HelpLink.svelte';
  import LookPage from '$lib/look/LookPage.svelte';
  import { BETTER_MAN_CORE, courseById, lessonOf, nextLesson } from '$lib/better-man-core.js';

  const course = $derived(courseById(page.params.id));
  const lesson = $derived(course ? lessonOf(course, page.url.searchParams.get('lesson')) : null);
  const next = $derived(course && lesson ? nextLesson(course, lesson.id) : null);
  const ANSWERS = ['Yes', 'A bit', 'Not really'] as const;
  let helped = $state('');
</script>

<svelte:head><title>Lesson done · Men's Conference SA</title></svelte:head>

<HelpLink />
<LookPage>
<main class="lesson-done" data-screen-code="BM-03">
  <p class="lk-label" role="note">Demo · nothing is recorded</p>
  <h1>Done. Sharp.</h1>
  {#if !course}
    <p class="lede">That course isn't here. <a href="/better-man/courses">See all courses</a>.</p>
  {:else}
    {#if lesson}<p class="lede">{lesson.title} · {course.title}</p>{/if}

    <section class="panel" aria-labelledby="c24-h">
      <h2 id="c24-h">Did that help? (optional)</h2>
      <div class="row" role="group" aria-labelledby="c24-h">
        {#each ANSWERS as a (a)}
          <button type="button" class="lk-btn sm ghost" aria-pressed={helped === a} onclick={() => (helped = a)}>{a}</button>
        {/each}
      </div>
      <p class="meta" role="status">{helped ? 'Thanks. Your answer stays on this screen: sending answers is not built yet.' : 'Your answer is not sent anywhere: sending answers is not built yet.'}</p>
    </section>

    {#if lesson?.applicable}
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
  h1 { margin: 0; }
  h2 { margin: 0; font: 500 calc(20px * var(--lk-a)) / 1.15 var(--lk-display); }
  .lede { margin: 0; }
  .panel { padding: 16px; border-radius: var(--lk-radius-card); background: var(--t-surface); box-shadow: var(--lk-lift); display: flex; flex-direction: column; gap: 10px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; }
  .lk-btn[aria-pressed='true'] { background: var(--t-text); color: var(--t-surface); }
  .meta { margin: 0; font-size: calc(13.5px * var(--lk-a)); color: var(--t-muted); line-height: 1.45; }
</style>
